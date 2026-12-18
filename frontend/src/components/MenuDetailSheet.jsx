import { useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { menuImageUrl } from '../api.js';
import { useApp } from '../AppContext.jsx';
import { SAUCES, rp } from '../lib.js';
import { BottomSheet } from './Overlay.jsx';
import { PopNumber } from './Motion.jsx';
import { useToast } from './Toast.jsx';
import { Button, QuantityStepper, StatusBadge, Swatch } from './ui.jsx';

/**
 * Popup detail menu (BottomSheet di mobile, Modal tengah di desktop) — design.md §14 & wireframe #2.
 * Menampilkan foto 4:3, ketersediaan, pemilih saus berupa chip, stepper jumlah, dan tombol tambah.
 */
export default function MenuDetailSheet({ item, fallbackColor, onClose, onAdded }) {
  const { addToCart } = useApp();
  const toast = useToast();
  const [sauce, setSauce] = useState(SAUCES[0]);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (item) {
      setSauce(SAUCES[0]);
      setQty(1);
    }
  }, [item]);

  const handleAdd = () => {
    if (!item || !item.available) return;
    addToCart(item, item.hasSauce ? sauce : '', qty);
    toast?.show(`${qty}× ${item.name} ditambahkan ke keranjang`, 'ok');
    onAdded?.(item);
    onClose?.();
  };

  return (
    <BottomSheet
      open={Boolean(item)}
      onClose={onClose}
      title={item?.name || 'Detail menu'}
      subtitle={item?.category}
      maxWidth="md:max-w-[480px]"
    >
      {item && (
        <div className="grid gap-4">
          <div className="relative">
            {item.imageAt ? (
              <div className="foto">
                <img
                  src={menuImageUrl(item)}
                  alt={item.name}
                  className={`w-full aspect-[4/3] object-cover ${item.available ? '' : 'grayscale-[60%] opacity-75'}`}
                />
              </div>
            ) : (
              <Swatch
                color={fallbackColor || '#E9DFD0'}
                label={item.category}
                className={item.available ? '' : 'grayscale-[60%] opacity-75'}
              />
            )}
            <div className="absolute top-3 left-3">
              <StatusBadge tone={item.available ? 'ready' : 'unavailable'}>
                {item.available ? 'Tersedia' : 'Habis'}
              </StatusBadge>
            </div>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-display font-semibold text-xl text-espresso">{item.name}</h3>
              <p className="text-sm text-muted mt-1 leading-relaxed">
                {item.description || 'Disajikan hangat dari dapur Kedai Bangjun.'}
              </p>
            </div>
            <span className="font-display font-semibold text-xl text-terracotta tabular-nums shrink-0">
              {rp(item.price)}
            </span>
          </div>

          {item.hasSauce && item.available && (
            <fieldset className="grid gap-2 pt-2 border-t border-line">
              <legend className="text-sm font-semibold text-espresso mb-1">
                Pilih saus <span className="text-xs font-normal text-muted">(wajib pilih satu)</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {SAUCES.map((s) => {
                  const active = sauce === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSauce(s)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${active
                        ? 'bg-espresso text-ivory border-espresso'
                        : 'bg-bg text-espresso border-line hover:bg-sand-soft'
                        }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
            <QuantityStepper
              value={qty}
              min={1}
              max={20}
              label={item.name}
              onDecrement={() => setQty((q) => Math.max(1, q - 1))}
              onIncrement={() => setQty((q) => Math.min(20, q + 1))}
            />
            <Button
              variant="primary"
              disabled={!item.available}
              onClick={handleAdd}
              className="flex-1 min-w-[200px] h-12"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>
                {item.available ? <>Tambah · <PopNumber value={rp(item.price * qty)} /></> : 'Sedang habis'}
              </span>
            </Button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
