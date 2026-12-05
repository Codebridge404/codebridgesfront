'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Boxes, Plus, RefreshCw, AlertTriangle, Store } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface InventoryHeaderBarProps {
  statusFilter: string;
  onOpenAdjustModal: () => void;
  onOpenReceiveModal: () => void;
  onOpenCrossOutletModal?: () => void;
}

export const InventoryHeaderBar: React.FC<InventoryHeaderBarProps> = ({
  statusFilter,
  onOpenAdjustModal,
  onOpenReceiveModal,
  onOpenCrossOutletModal,
}) => {
  const { translateText } = useTranslation();
  return (
    <motion.div
      initial={{ opacity: 0, x: -15 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          {statusFilter === 'low_stock' ? (
            <>
              <AlertTriangle className="w-6 h-6 text-amber-500" />
              {translateText('Low Stock Items & Reorder Dashboard')}
            </>
          ) : (
            <>
              <Boxes className="w-6 h-6 text-brand" />
              {translateText('Inventory Operations & Stock Levels')}
            </>
          )}
        </h1>
        <p className="text-xs text-slate-500">
          {statusFilter === 'low_stock'
            ? translateText('Monitoring products with inventory balances at or below minimum reorder thresholds requiring replenishment.')
            : translateText('Real-time stock balance tracking, low stock monitoring, and inventory movements')}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
        {onOpenCrossOutletModal && (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenCrossOutletModal}
            className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Store className="w-4 h-4 text-brand" />
            {translateText('Nearby Outlets')}
          </motion.button>
        )}

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onOpenAdjustModal}
          className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-xs shadow-xs flex items-center gap-1.5"
        >
          <RefreshCw className="w-4 h-4 text-slate-500" />
          {translateText('Stock Adjustment')}
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onOpenReceiveModal}
          className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs shadow-md shadow-brand/20 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          {translateText('Receive Stock Shipment')}
        </motion.button>
      </div>
    </motion.div>
  );
};
