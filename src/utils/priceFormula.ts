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
// minus Discount % of profit only). Customer UI shows ETB price only:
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
