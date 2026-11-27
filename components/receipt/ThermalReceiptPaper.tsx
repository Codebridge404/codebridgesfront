/**
 * Author: Antigravity Team
 * Date: 2026-11-17
 * Task: BD-0160 - POS Terminal & Current Order Dynamic Organization Receipt Template Integration
 */
'use client';

import React, { useEffect, useState } from 'react';
import { mergeReceiptOutlet } from '@/lib/posReceiptUtils';
import { useTranslation } from '@/components/common';

interface ThermalReceiptPaperProps {
  sale: any;
  lines: any[];
  outlet: any;
  cashier?: any;
  register?: any;
  payments?: any[];
  is_reprint?: boolean;
  print_count?: number;
  print_badge?: string;
  hide_badge?: boolean;
  formattedDate: string;
}

export function ThermalReceiptPaper({
  sale,
  lines,
  outlet: rawOutlet,
  cashier,
  register,
  payments,
  is_reprint,
  print_count,
  print_badge,
  hide_badge = false,
  formattedDate,
}: ThermalReceiptPaperProps) {
  const { translateText } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const outlet = mounted ? mergeReceiptOutlet(rawOutlet) : (rawOutlet || {});
  const primaryPayment = payments && payments.length > 0 ? payments[0] : null;
  const is58mm = outlet.paper_width === "58mm";

  return (
    <div
      id="printable-thermal-receipt"
      className={`${is58mm ? "w-[230px]" : "w-[300px]"} bg-white p-4 sm:p-5 border border-slate-200 shadow-sm rounded-xl font-mono text-[11px] leading-tight text-slate-900 select-text`}
    >
      {/* Original / Reprint Badge */}
      {!hide_badge && (
        <div className="text-center mb-3">
          <span
            className={`inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
              is_reprint || (print_count && print_count > 1)
                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
            }`}
          >
            {print_badge || (is_reprint ? `*** ${translateText('REPRINT RECEIPT')} (#${print_count || 2}) ***` : `*** ${translateText('ORIGINAL RECEIPT')} ***`)}
          </span>
        </div>
      )}

      {/* Store / Outlet Branding Header */}
      <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-300">
        {outlet?.logo_url && (
          <div className="flex justify-center mb-1.5">
            <img
              src={outlet.logo_url}
              alt="Logo"
              className="max-h-12 max-w-[150px] object-contain grayscale contrast-125"
            />
          </div>
        )}
        <h2 className="font-extrabold text-sm uppercase tracking-tight text-slate-900">
          {outlet?.name || 'CodeBridges POS'}
        </h2>
        {outlet?.address && <p className="text-[10px] text-slate-600 leading-snug">{outlet.address}</p>}
        {outlet?.phone && <p className="text-[10px] text-slate-600">Tel: {outlet.phone}</p>}
        {outlet?.vat_tin && <p className="text-[10px] text-slate-600 font-mono">VAT TIN: {outlet.vat_tin}</p>}
        {outlet?.receipt_header && (
          <p className="text-[10px] italic text-slate-500 pt-1 border-t border-slate-100 mt-1 whitespace-pre-line">
            {outlet.receipt_header}
          </p>
        )}
      </div>

      {/* Metadata (Receipt No, Date, Order Mode & Table, Customer, Cashier, Register) */}
      <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1 text-[10px]">
        <div className="flex justify-between">
          <span className="text-slate-500">{translateText('Receipt No:')}:</span>
          <span className="font-extrabold text-slate-900">{sale?.receipt_number || 'REC-00000'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">{translateText('Date/Time:')}</span>
          <span>{formattedDate}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">{translateText('Dining Mode:')}</span>
          <span className="font-extrabold uppercase">
            {sale?.order_type === 'dine_in'
              ? `${translateText('Dine-In')} (${sale?.table_name || translateText('Open Table')})`
              : sale?.order_type === 'takeaway'
              ? translateText('Takeaway')
              : sale?.order_type === 'delivery'
              ? translateText('Delivery')
              : translateText('Dine-In')}
          </span>
        </div>
        {sale?.customer_name && (
          <div className="flex justify-between">
            <span className="text-slate-500">{translateText('Customer')}:</span>
            <span className="font-bold text-slate-900">{sale.customer_name}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-slate-500">{translateText('Cashier')}:</span>
          <span className="font-bold">{cashier?.name || translateText('Admin Cashier')}</span>
        </div>
        {register?.name && (
          <div className="flex justify-between">
            <span className="text-slate-500">{translateText('Register')}:</span>
            <span>{register.name}</span>
          </div>
        )}
      </div>

      {/* Line Items List (4 Columns: Item, QTY, Price, Total) */}
      <div className="py-3 border-b border-dashed border-slate-300 space-y-2">
        <div className="grid grid-cols-12 gap-1 font-bold text-[9.5px] text-slate-500 uppercase tracking-wider pb-1 border-b border-slate-200">
          <span className="col-span-5 text-left">{translateText('Item')}</span>
          <span className="col-span-2 text-center">{translateText('QTY')}</span>
          <span className="col-span-2 text-right">{translateText('Price')}</span>
          <span className="col-span-3 text-right">{translateText('Total')}</span>
        </div>

        {lines && lines.length > 0 ? (
          lines.map((line: any, idx: number) => (
            <div key={idx} className="space-y-0.5">
              <div className="grid grid-cols-12 gap-1 items-start text-[10.5px]">
                <span className="col-span-5 font-semibold text-left whitespace-normal break-words leading-snug">
                  {line.product_name}
                </span>
                <span className="col-span-2 text-center tabular-nums text-slate-700">
                  {line.quantity}
                </span>
                <span className="col-span-2 text-right tabular-nums text-slate-700">
                  {Number(line.unit_price || 0).toFixed(2)}
                </span>
                <span className="col-span-3 text-right font-bold tabular-nums text-slate-900">
                  ${Number(line.subtotal || 0).toFixed(2)}
                </span>
              </div>
              {Number(line.discount_amount) > 0 && (
                <div className="text-[9.5px] text-rose-600 font-bold text-right">
                  Disc: -${Number(line.discount_amount).toFixed(2)}
                </div>
              )}
            </div>
          ))
        ) : (
          <p className="text-center text-slate-400 text-[10px]">{translateText('No line items')}</p>
        )}
      </div>

      {/* Financial Totals */}
      <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1.5 text-[11px]">
        <div className="flex justify-between text-slate-600">
          <span>{translateText('Subtotal')}:</span>
          <span>${Number(sale?.subtotal || 0).toFixed(2)}</span>
        </div>

        {Number(sale?.discount_total) > 0 && (
          <div className="flex justify-between text-rose-600 font-semibold">
            <span>{translateText('Discount')}:</span>
            <span>-${Number(sale.discount_total).toFixed(2)}</span>
          </div>
        )}

        {Number(sale?.tax_total) > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>{outlet?.tax_label ? `${translateText('Tax')} (${outlet.tax_label}):` : `${translateText('Tax (VAT):')}`}</span>
            <span>${Number(sale.tax_total).toFixed(2)}</span>
          </div>
        )}

        <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1 border-t border-slate-200">
          <span>{translateText('GRAND TOTAL:')}</span>
          <span>${Number(sale?.grand_total || 0).toFixed(2)}</span>
        </div>
      </div>

      {/* Tender & Payment Info */}
      <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1 text-[10px]">
        <div className="flex justify-between font-semibold">
          <span className="text-slate-500">{translateText('Payment Method:')}</span>
          <span className="uppercase">{primaryPayment?.tender_type || translateText('CASH')}</span>
        </div>
        {primaryPayment?.tender_type === 'cash' && (
          <>
            <div className="flex justify-between">
              <span className="text-slate-500">{translateText('Tendered:')}</span>
              <span>${Number(primaryPayment?.amount || sale?.grand_total || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900">
              <span className="text-slate-500">{translateText('Change:')}</span>
              <span>
                $
                {Math.max(
                  0,
                  Number(primaryPayment?.amount || 0) - Number(sale?.grand_total || 0)
                ).toFixed(2)}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Receipt Footer */}
      <div className="pt-3 text-center space-y-2">
        {outlet?.receipt_footer ? (
          <p className="text-[10px] text-slate-600 italic leading-snug whitespace-pre-line">{outlet.receipt_footer}</p>
        ) : (
          <p className="text-[10px] text-slate-500 italic">{translateText('Thank you for your visit! Please come again.')}</p>
        )}

        {/* Pseudo Barcode Representation */}
        <div className="pt-2 flex flex-col items-center justify-center gap-1">
          <div className={`${is58mm ? "w-36" : "w-48"} h-8 bg-slate-900 flex items-center justify-between px-2 text-white font-mono text-[9px] tracking-widest rounded-xs`}>
            <span>||||||||||||||||||||||||||||||||||||||||||||</span>
          </div>
          <span className="text-[9px] text-slate-400 font-mono">{sale?.receipt_number}</span>
        </div>
      </div>
    </div>
  );
}
