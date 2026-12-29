/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React from 'react';
import { motion, Variants } from 'framer-motion';
import { Clock, AlertOctagon, AlertTriangle, Package, Trash2 } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface ExpiredProductsTableProps {
  items: any[];
  loading: boolean;
  onOpenDisposeModal: (item: any) => void;
}

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.03, duration: 0.25, ease: 'easeOut' as const },
  }),
};

export const ExpiredProductsTable: React.FC<ExpiredProductsTableProps> = ({
  items,
  loading,
  onOpenDisposeModal,
}) => {
  const { translateText } = useTranslation();
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none overflow-hidden">
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400 dark:text-slate-500 font-medium">
          {translateText('Loading perishable inventory...')}
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 text-center space-y-3">
          <Clock className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
            {translateText('No expired or near-expiry products found')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              <tr>
                <th className="py-3.5 px-4">{translateText('Product Name')}</th>
                <th className="py-3.5 px-4">{translateText('SKU')}</th>
                <th className="py-3.5 px-4">{translateText('Category')}</th>
                <th className="py-3.5 px-4">{translateText('Expiry Date')}</th>
                <th className="py-3.5 px-4">{translateText('Days Status')}</th>
                <th className="py-3.5 px-4 text-right">{translateText('On Hand Stock')}</th>
                <th className="py-3.5 px-4 text-right">{translateText('Valuation at Risk')}</th>
                <th className="py-3.5 px-4 text-right">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
              {items.map((item, idx) => {
                const isExpired = item.status === 'expired';
                const days = item.days_left;

                return (
                  <motion.tr
                    key={item.product_id}
                    custom={idx}
                    initial="hidden"
                    animate="visible"
                    variants={cardVariants}
                    className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.product_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-slate-100 text-xs">{item.product_name}</p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500">
                            {translateText('Outlet:')}{' '}
                            {item.outlet_name || translateText('All')}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">{item.sku}</td>

                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-[10px]">
                        {item.category_name || translateText('General')}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                      {item.expiry_date}
                    </td>

                    <td className="py-3.5 px-4">
                      {isExpired ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
                          <AlertOctagon className="w-3 h-3" /> {translateText('Expired')} ({Math.abs(days)}
                          {translateText('d ago')})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                          <AlertTriangle className="w-3 h-3" /> {days} {translateText('days left')}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 dark:text-slate-100">
                      {item.on_hand}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                      ${((item.on_hand || 0) * (item.cost_price || item.price || 0)).toFixed(2)}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenDisposeModal(item)}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-300 font-bold text-[11px] transition-colors inline-flex items-center gap-1 border border-rose-200 dark:border-rose-800/60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> {translateText('Write Off')}
                      </button>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
