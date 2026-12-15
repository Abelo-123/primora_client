import { formatETB } from '../constants';

export interface PriceFormulaResult {
    finalRate: number;   // Customer price per 1000, ETB
    unitPrice: number;
    quantity: number;
    subtotal: number;
    finalTotal: number;
    perThousandEquation: string;
    totalChargeEquation: string;
}

// Backend returns the final customer ETB rate (base cost + Profit %,
// minus real Discount % off gross, capped at profit). Customer UI shows ETB price only:
// no multiplier, no profit/discount percent, no provider cost.
export function calculatePriceFormula(
    serviceRate: number,
    _originalRateInput?: number,
    _legacyRateInput = 1,
    quantity = 1000,
    _legacyProfitInput = 0
): PriceFormulaResult {
    const finalRate = Math.max(0, serviceRate || 0);
    const unitFactor = quantity / 1000;
    const finalTotal = finalRate * unitFactor;
    return {
        finalRate,
        unitPrice: finalRate / 1000,
        quantity,
        subtotal: finalTotal,
        finalTotal,
        perThousandEquation: `${formatETB(finalRate)} / 1k`,
        totalChargeEquation: `${formatETB(finalRate)} / 1k x ${quantity.toLocaleString()} = ${finalTotal.toFixed(2)} ETB`,
    };
}

export function maxCustomerDiscountPercent(profitPercent: number): number {
    const profit = Number.isFinite(profitPercent) ? Math.max(0, Math.min(1000, profitPercent)) : 0;
    return profit > 0 ? (profit / (100 + profit)) * 100 : 0;
}
export function effectiveCustomerDiscountPercent(profitPercent: number, discountPercent: number): number {
    const requested = Number.isFinite(discountPercent) ? Math.max(0, Math.min(100, discountPercent)) : 0;
    return Math.min(requested, maxCustomerDiscountPercent(profitPercent));
}
