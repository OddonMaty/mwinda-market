'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { productImageUrl } from '../lib';
import { Check, CreditCard, Lock, MapPin, Plus, ShieldCheck, Smartphone, Truck, Wallet } from 'lucide-react';
import { Price } from './Locale';
import { useI18n } from './I18n';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input, Textarea } from './ui';

import { api, errorMessage, useAuth } from './AuthProvider';
import { useCart } from './CartProvider';
import { useCountries } from './Geo';

export interface Address { id: string; label: string; city: string; address: string; phone: string; isDefault: boolean }
export const e164 = (v: FormDataEntryValue | null): string => String(v ?? '').replace(/[\s.-]/g, '');

type PayMethod = 'cod' | 'mobile_money';

function Step({ n, title, desc, children }: { n: number; title: string; desc?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex-row items-start gap-3">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{n}</span>
        <div className="grid gap-1"><CardTitle>{title}</CardTitle>{desc && <CardDescription>{desc}</CardDescription>}</div>
      </CardHeader>
      <CardContent className="grid gap-3">{children}</CardContent>
    </Card>
  );
}

function Choice({ active, onSelect, icon: Icon, title, text, extra }: { active: boolean; onSelect: () => void; icon: typeof MapPin; title: string; text: string; extra?: React.ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={active} onClick={onSelect}
      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors sm:p-4 ${active ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'bg-card hover:border-primary/50 hover:bg-muted/40'}`}>
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}><Icon className="size-4" /></span>
      <span className="grid min-w-0 flex-1 gap-0.5"><b className="text-sm">{title}</b><span className="text-xs text-muted-foreground">{text}</span>{extra}</span>
      <span className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>{active && <Check className="size-3" />}</span>
    </button>
  );
}

export function CheckoutArea() {
  useI18n();
  const router = useRouter();
  const { user, ready, notify, openLogin } = useAuth();
  const cart = useCart();
  const cities = useCountries().find((c) => c.code === (user?.countryCode ?? 'CD'))?.cities ?? [];
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [newForm, setNewForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<PayMethod>('mobile_money');
  const [f, setF] = useState({ phone: '', city: '', address: '', save: true });

  const loadAddresses = useCallback(async () => {
    const r = await api<{ addresses: Address[] }>('/me/addresses');
    if (r.ok) {
      const list = r.data.addresses ?? [];
      setAddresses(list);
      setSelected((cur) => cur ?? (list.find((a) => a.isDefault) ?? list[0])?.id ?? null);
      if (list.length === 0) setNewForm(true);
    }
    setLoaded(true);
  }, []);
  useEffect(() => { if (user) void loadAddresses(); }, [user, loadAddresses]);

  const gate = (text: string, label: string, onClick: () => void) => (
    <div className="ui mx-auto max-w-md py-6"><Card><CardContent className="grid gap-4 p-6 text-center"><p className="text-sm text-muted-foreground">{text}</p><Button onClick={onClick}>{label}</Button></CardContent></Card></div>
  );
  if (!ready) return <p className="empty-collection">Chargement…</p>;
  if (!user) return gate('Connectez-vous pour finaliser votre commande.', 'Se connecter / Créer un compte', () => openLogin('signin', '/commande'));
  if (cart.items.length === 0) return gate('Votre panier est vide.', 'Découvrir le catalogue', () => router.push('/collection'));

  const useNew = newForm || addresses.length === 0;

  async function place() {
    let ship: { shippingPhone: string; shippingCity: string; shippingAddress: string };
    if (useNew) {
      ship = { shippingPhone: e164(f.phone || user?.phone || ''), shippingCity: f.city.trim(), shippingAddress: f.address.trim() };
      if (ship.shippingPhone.length < 8) return notify('Indiquez un numéro de téléphone valide.');
      if (!ship.shippingCity) return notify('Indiquez votre ville.');
      if (ship.shippingAddress.length < 5) return notify('Indiquez votre adresse complète.');
    } else {
      const a = addresses.find((x) => x.id === selected);
      if (!a) return notify('Merci de sélectionner une adresse.');
      ship = { shippingPhone: a.phone, shippingCity: a.city, shippingAddress: a.address };
    }
    setBusy(true);
    if (useNew && f.save) await api('/me/addresses', { method: 'POST', body: { label: 'Adresse', city: ship.shippingCity, address: ship.shippingAddress, phone: ship.shippingPhone } });
    const r = await api<{ order: { number: string; checkoutUrl?: string | null; paymentError?: string | null } }>('/orders', {
      method: 'POST',
      body: { items: cart.items.map((i) => ({ id: i.id, quantity: i.quantity, color: i.color, size: i.size })), ...ship, paymentMethod: method },
    });
    setBusy(false);
    if (!r.ok) return notify(errorMessage(r.data.code) === 'Une erreur est survenue. Réessayez.' ? (r.data.message ?? errorMessage(r.data.code)) : errorMessage(r.data.code));
    cart.clear();
    if (r.data.order.checkoutUrl) return window.location.assign(r.data.order.checkoutUrl); // page de paiement sécurisée de l'agrégateur
    if (method === 'mobile_money') notify(`Commande ${r.data.order.number} créée. Le paiement n’a pas pu démarrer : reprenez-le avec « Payer maintenant » dans Mon compte.`);
    else notify(`Commande ${r.data.order.number} envoyée à la boutique : elle doit l’accepter, vous serez notifié. Suivi dans « Mon compte ».`);
    router.push('/compte');
  }

  const count = cart.items.reduce((s, i) => s + i.quantity, 0);
  return (
    <div className="ui mx-auto grid w-full max-w-5xl items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="grid gap-5">
        <Step n={1} title="Adresse de livraison" desc="Où souhaitez-vous recevoir votre colis ?">
          {!loaded ? <p className="text-sm text-muted-foreground">Chargement…</p> : (
            <>
              {addresses.length > 0 && (
                <div role="radiogroup" className="grid gap-2.5">
                  {addresses.map((a) => (
                    <Choice key={a.id} active={!useNew && a.id === selected} onSelect={() => { setSelected(a.id); setNewForm(false); }} icon={MapPin} title={a.label} text={`${a.address} · ${a.city} · ${a.phone}`} />
                  ))}
                  <Choice active={useNew} onSelect={() => setNewForm(true)} icon={Plus} title="Utiliser une nouvelle adresse" text="Saisissez les informations de livraison" />
                </div>
              )}
              {useNew && (
                <div className="grid gap-3 rounded-xl border bg-muted/30 p-3.5 sm:p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Téléphone de livraison"><Input type="tel" inputMode="tel" autoComplete="tel" placeholder="+243…" value={f.phone || user.phone || ''} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
                    <Field label="Ville">
                      <Input type="text" list="shippingCities" autoComplete="address-level2" placeholder="Votre ville" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
                      <datalist id="shippingCities">{cities.map((c) => <option key={c.slug} value={c.name} />)}</datalist>
                    </Field>
                  </div>
                  <Field label="Adresse complète" hint="Quartier, avenue, numéro, point de repère…"><Textarea rows={3} autoComplete="street-address" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
                  <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--primary)]" checked={f.save} onChange={(e) => setF({ ...f, save: e.target.checked })} /><span>Enregistrer cette adresse pour la prochaine fois</span></label>
                </div>
              )}
            </>
          )}
        </Step>

        <Step n={2} title="Mode de paiement" desc="Vous ne payez qu’après avoir vérifié le récapitulatif.">
          <div role="radiogroup" className="grid gap-2.5">
            <Choice active={method === 'mobile_money'} onSelect={() => setMethod('mobile_money')} icon={Smartphone} title="Mobile Money"
              text="Payez en ligne depuis votre téléphone, sur une page sécurisée"
              extra={<span className="mt-1.5 flex flex-wrap gap-1.5">{['M-Pesa', 'Airtel Money', 'Orange Money', 'Afrimoney'].map((p) => <span key={p} className="rounded-full border bg-card px-2 py-0.5 text-[11px] text-muted-foreground">{p}</span>)}</span>} />
            <Choice active={method === 'cod'} onSelect={() => setMethod('cod')} icon={Wallet} title="Paiement à la livraison" text="Vous réglez en espèces à la réception du colis" />
          </div>
          <p className="flex items-start gap-2 text-xs text-muted-foreground"><Lock className="mt-0.5 size-3.5 shrink-0" />
            {method === 'mobile_money' ? 'Après confirmation, vous êtes redirigé vers la page de paiement sécurisée pour choisir votre opérateur et valider sur votre téléphone.' : 'La boutique doit d’abord accepter votre commande ; vous êtes prévenu par notification.'}</p>
        </Step>
      </div>

      <aside className="grid gap-4 lg:sticky lg:top-24">
        <Card>
          <CardHeader><CardTitle>Récapitulatif</CardTitle><CardDescription>{count} article{count > 1 ? 's' : ''}</CardDescription></CardHeader>
          <CardContent className="grid gap-4">
            <ul className="grid gap-3">
              {cart.items.map((item) => (
                <li key={`${item.id}-${item.color}-${item.size}`} className="flex gap-3">
                  <img src={productImageUrl(item.image, 120, 120)} alt={item.name} className="size-14 shrink-0 rounded-lg border object-cover" />
                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <p className="line-clamp-2 text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">Qté {item.quantity}{item.color ? ` · ${item.color}` : ''}{item.size ? ` · ${item.size}` : ''}</p>
                  </div>
                  <p className="shrink-0 text-sm font-medium"><Price usd={item.price * item.quantity} local={false} /></p>
                </li>
              ))}
            </ul>
            <div className="grid gap-1.5 border-t pt-3 text-sm">
              <div className="flex justify-between text-muted-foreground"><span>Sous-total</span><span><Price usd={cart.subtotal} local={false} /></span></div>
              <div className="flex justify-between text-muted-foreground"><span>Livraison</span><span>Selon la boutique</span></div>
              <div className="flex items-baseline justify-between"><b>Total</b><b className="text-lg"><Price usd={cart.subtotal} /></b></div>
            </div>
            <Button size="lg" className="w-full" disabled={busy || !loaded} onClick={() => void place()}>
              {method === 'mobile_money' ? <CreditCard /> : <Truck />}{busy ? 'Un instant…' : method === 'mobile_money' ? 'Confirmer et payer' : 'Confirmer la commande'}
            </Button>
            <ul className="grid gap-1.5 text-xs text-muted-foreground">
              <li className="flex items-center gap-2"><ShieldCheck className="size-3.5 shrink-0 text-primary" />Paiement sécurisé, vos données bancaires ne transitent pas par nos serveurs</li>
              <li className="flex items-center gap-2"><Truck className="size-3.5 shrink-0 text-primary" />Zones, délais et frais : voir la fiche de chaque produit</li>
              <li className="flex items-center gap-2"><Check className="size-3.5 shrink-0 text-primary" />Suivi de commande dans Mon compte</li>
            </ul>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
