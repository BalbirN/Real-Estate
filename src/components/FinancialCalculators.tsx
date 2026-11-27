import { Calculator, IndianRupee, Landmark, Percent } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatINR } from '../shared/formatters';
import type { MarketRegion } from '../shared/types';

export interface FinancialCalculatorProps {
  initialPrice?: number;
  initialMarket?: MarketRegion;
  initialCity?: string;
  compact?: boolean;
  onRequestLoanAssistance?: (summary: string) => void;
}

type JurisdictionKey = 'uttarakhand' | 'delhi' | 'haryana' | 'up';

const STAMP_DUTY_GUIDES: Record<
  JurisdictionKey,
  {
    label: string;
    maleRatePct: number;
    femaleRatePct: number;
    registrationPct: number;
    note: string;
  }
> = {
  uttarakhand: {
    label: 'Uttarakhand (Dehradun, Rishikesh, Haridwar, Mussoorie)',
    maleRatePct: 5.0,
    femaleRatePct: 3.75,
    registrationPct: 2.0,
    note: 'Indicative Uttarakhand stamp duty (female concession subject to statutory cap) plus ~2% registration fee.',
  },
  haryana: {
    label: 'Haryana NCR (Gurugram, Faridabad — Urban)',
    maleRatePct: 7.0,
    femaleRatePct: 5.0,
    registrationPct: 1.0,
    note: 'Indicative urban municipal stamp duty in Haryana NCR; registration slab varies by property value.',
  },
  up: {
    label: 'Uttar Pradesh NCR (Noida, Greater Noida, Ghaziabad)',
    maleRatePct: 7.0,
    femaleRatePct: 6.0,
    registrationPct: 1.0,
    note: 'Indicative UP NCR stamp duty (female rebate applies up to prescribed threshold) plus 1% registration.',
  },
  delhi: {
    label: 'NCT of Delhi',
    maleRatePct: 6.0,
    femaleRatePct: 4.0,
    registrationPct: 1.0,
    note: 'Indicative Delhi stamp duty (4% female, 6% male, 5% joint) plus 1% registration charge.',
  },
};

function resolveJurisdiction(market?: MarketRegion, city?: string): JurisdictionKey {
  if (market === 'Uttarakhand') return 'uttarakhand';
  if (city === 'Delhi') return 'delhi';
  if (city === 'Gurugram' || city === 'Faridabad') return 'haryana';
  if (city === 'Noida' || city === 'Greater Noida' || city === 'Ghaziabad') return 'up';
  return 'haryana';
}

export function EmiAndYieldCalculator({
  initialPrice = 25000000,
  initialMarket,
  initialCity,
  compact = false,
  onRequestLoanAssistance,
}: FinancialCalculatorProps) {
  const [activeTab, setActiveTab] = useState<'emi' | 'yield'>('emi');
  const [propertyPrice, setPropertyPrice] = useState<number>(initialPrice > 0 ? initialPrice : 25000000);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);
  const [interestRate, setInterestRate] = useState<number>(8.7);
  const [tenureYears, setTenureYears] = useState<number>(20);

  const [jurisdiction, setJurisdiction] = useState<JurisdictionKey>(() =>
    resolveJurisdiction(initialMarket, initialCity)
  );
  const [buyerProfile, setBuyerProfile] = useState<'standard' | 'female'>('standard');
  const [monthlyRent, setMonthlyRent] = useState<number>(() =>
    Math.max(25000, Math.round(((initialPrice > 0 ? initialPrice : 25000000) * 0.0035) / 5000) * 5000)
  );

  useEffect(() => {
    if (initialPrice && initialPrice > 0) {
      setPropertyPrice(initialPrice);
      setMonthlyRent(Math.max(25000, Math.round((initialPrice * 0.0035) / 5000) * 5000));
    }
  }, [initialPrice]);

  useEffect(() => {
    setJurisdiction(resolveJurisdiction(initialMarket, initialCity));
  }, [initialMarket, initialCity]);

  const emiMetrics = useMemo(() => {
    const safePrice = Math.max(1000000, propertyPrice || 0);
    const downPayment = Math.round((safePrice * downPaymentPct) / 100);
    const principal = Math.max(0, safePrice - downPayment);
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;

    let monthlyEmi = 0;
    if (principal > 0 && months > 0) {
      if (monthlyRate === 0) {
        monthlyEmi = principal / months;
      } else {
        const factor = Math.pow(1 + monthlyRate, months);
        monthlyEmi = (principal * monthlyRate * factor) / (factor - 1);
      }
    }

    const totalPayable = monthlyEmi * months;
    const totalInterest = Math.max(0, totalPayable - principal);
    const principalSharePct = totalPayable > 0 ? Math.round((principal / totalPayable) * 100) : 100;
    const interestSharePct = 100 - principalSharePct;

    return {
      downPayment,
      principal,
      monthlyEmi: Math.round(monthlyEmi),
      totalInterest: Math.round(totalInterest),
      totalPayable: Math.round(totalPayable),
      principalSharePct,
      interestSharePct,
    };
  }, [propertyPrice, downPaymentPct, interestRate, tenureYears]);

  const yieldMetrics = useMemo(() => {
    const safePrice = Math.max(1000000, propertyPrice || 0);
    const guide = STAMP_DUTY_GUIDES[jurisdiction];
    const stampPct = buyerProfile === 'female' ? guide.femaleRatePct : guide.maleRatePct;
    const stampDutyAmount = Math.round((safePrice * stampPct) / 100);
    const registrationAmount = Math.round((safePrice * guide.registrationPct) / 100);
    const totalAcquisitionCost = safePrice + stampDutyAmount + registrationAmount;

    const annualRent = Math.max(0, monthlyRent) * 12;
    const grossYieldPct = safePrice > 0 ? (annualRent / safePrice) * 100 : 0;
    const netYieldOnAcquisitionPct =
      totalAcquisitionCost > 0 ? ((annualRent * 0.9) / totalAcquisitionCost) * 100 : 0;
    const paybackYears = annualRent > 0 ? totalAcquisitionCost / annualRent : 0;

    return {
      guide,
      stampPct,
      stampDutyAmount,
      registrationAmount,
      totalAcquisitionCost,
      annualRent,
      grossYieldPct,
      netYieldOnAcquisitionPct,
      paybackYears,
    };
  }, [propertyPrice, jurisdiction, buyerProfile, monthlyRent]);

  const pricePresets = [
    { label: '₹1.25 Cr', value: 12500000 },
    { label: '₹2.50 Cr', value: 25000000 },
    { label: '₹4.50 Cr', value: 45000000 },
    { label: '₹8.00 Cr', value: 80000000 },
  ];

  return (
    <section
      aria-label="Home Loan EMI and Investment Yield Calculator"
      className="border border-slate-200 rounded-xl bg-white overflow-hidden"
    >
      {/* Header & Mode Switcher */}
      <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Calculator className="w-4 h-4 text-[#0F4C3A] shrink-0" />
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {compact ? 'EMI & Investment Estimator' : 'Home Loan EMI & Yield Calculator'}
            </h2>
            <p className="text-xs text-slate-600">
              Estimate monthly mortgage payments, regional stamp duty, and gross rental yield
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Calculator mode"
          className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'emi'}
            onClick={() => setActiveTab('emi')}
            className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'emi'
                ? 'bg-[#0F4C3A] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Home Loan EMI
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'yield'}
            onClick={() => setActiveTab('yield')}
            className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'yield'
                ? 'bg-[#0F4C3A] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Stamp Duty &amp; Yield
          </button>
        </div>
      </div>

      <div className={`p-5 sm:p-6 grid grid-cols-1 ${compact ? 'md:grid-cols-12' : 'lg:grid-cols-12'} gap-6 items-start`}>
        {/* Left Inputs Column */}
        <div className={`${compact ? 'md:col-span-7' : 'lg:col-span-7'} space-y-5`}>
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor={`calc-price-${compact ? 'c' : 'f'}`} className="text-xs font-medium text-slate-700">
                Property Value (INR)
              </label>
              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatINR(propertyPrice, false)}
              </span>
            </div>
            <input
              id={`calc-price-${compact ? 'c' : 'f'}`}
              type="range"
              min={2500000}
              max={150000000}
              step={500000}
              value={Math.min(150000000, Math.max(2500000, propertyPrice))}
              onChange={(e) => setPropertyPrice(Number(e.target.value))}
              className="w-full accent-[#0F4C3A] cursor-pointer"
            />
            {!compact && (
              <div className="flex flex-wrap gap-2 mt-2">
                {pricePresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setPropertyPrice(preset.value)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md border text-xs font-mono tabular-nums cursor-pointer transition-colors ${
                      propertyPrice === preset.value
                        ? 'border-[#0F4C3A] bg-[#0F4C3A]/5 text-[#0F4C3A] font-medium'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeTab === 'emi' ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor={`calc-dp-${compact ? 'c' : 'f'}`} className="text-xs font-medium text-slate-700">
                    Down Payment ({downPaymentPct}%)
                  </label>
                  <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                    {formatINR(emiMetrics.downPayment, false)}
                  </span>
                </div>
                <input
                  id={`calc-dp-${compact ? 'c' : 'f'}`}
                  type="range"
                  min={10}
                  max={75}
                  step={5}
                  value={downPaymentPct}
                  onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                  className="w-full accent-[#0F4C3A] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                  <span>10%</span>
                  <span>Loan LTV: {100 - downPaymentPct}%</span>
                  <span>75%</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor={`calc-rate-${compact ? 'c' : 'f'}`} className="text-xs font-medium text-slate-700">
                      Interest Rate (p.a.)
                    </label>
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {interestRate.toFixed(1)}%
                    </span>
                  </div>
                  <input
                    id={`calc-rate-${compact ? 'c' : 'f'}`}
                    type="range"
                    min={6.5}
                    max={13.5}
                    step={0.1}
                    value={interestRate}
                    onChange={(e) => setInterestRate(Number(e.target.value))}
                    className="w-full accent-[#0F4C3A] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                    <span>6.5%</span>
                    <span>13.5%</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor={`calc-tenure-${compact ? 'c' : 'f'}`} className="text-xs font-medium text-slate-700">
                      Loan Tenure
                    </label>
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {tenureYears} Years
                    </span>
                  </div>
                  <input
                    id={`calc-tenure-${compact ? 'c' : 'f'}`}
                    type="range"
                    min={5}
                    max={30}
                    step={1}
                    value={tenureYears}
                    onChange={(e) => setTenureYears(Number(e.target.value))}
                    className="w-full accent-[#0F4C3A] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                    <span>5 yrs</span>
                    <span>30 yrs</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor={`calc-jurisdiction-${compact ? 'c' : 'f'}`} className="block text-xs font-medium text-slate-700 mb-1.5">
                  State / Market Jurisdiction
                </label>
                <select
                  id={`calc-jurisdiction-${compact ? 'c' : 'f'}`}
                  value={jurisdiction}
                  onChange={(e) => setJurisdiction(e.target.value as JurisdictionKey)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                >
                  {(Object.keys(STAMP_DUTY_GUIDES) as JurisdictionKey[]).map((key) => (
                    <option key={key} value={key}>
                      {STAMP_DUTY_GUIDES[key].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    Buyer Registration Profile
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setBuyerProfile('standard')}
                      className={`min-h-[38px] text-xs font-medium rounded-md cursor-pointer transition-colors ${
                        buyerProfile === 'standard'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Standard / Male
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuyerProfile('female')}
                      className={`min-h-[38px] text-xs font-medium rounded-md cursor-pointer transition-colors ${
                        buyerProfile === 'female'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Female Owner
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor={`calc-rent-${compact ? 'c' : 'f'}`} className="block text-xs font-medium text-slate-700 mb-1.5">
                    Expected Monthly Rent (INR)
                  </label>
                  <input
                    id={`calc-rent-${compact ? 'c' : 'f'}`}
                    type="number"
                    min={0}
                    step={5000}
                    value={monthlyRent}
                    onChange={(e) => setMonthlyRent(Math.max(0, Number(e.target.value)))}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                {yieldMetrics.guide.note} Verify exact circle-rate stamp duty with legal counsel before execution.
              </p>
            </>
          )}
        </div>

        {/* Right Summary Panel */}
        <div
          className={`${compact ? 'md:col-span-5' : 'lg:col-span-5'} rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-4`}
        >
          {activeTab === 'emi' ? (
            <>
              <div>
                <div className="text-xs text-slate-500">Estimated Monthly EMI</div>
                <div className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F4C3A] tabular-nums mt-1">
                  ₹{emiMetrics.monthlyEmi.toLocaleString('en-IN')}
                  <span className="text-xs font-sans font-normal text-slate-500"> / mo</span>
                </div>
              </div>

              {/* Principal vs Interest Visual Ratio Bar */}
              <div className="space-y-1.5">
                <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200 flex">
                  <div
                    className="bg-[#0F4C3A] h-full"
                    style={{ width: `${emiMetrics.principalSharePct}%` }}
                  />
                  <div
                    className="bg-amber-600/80 h-full"
                    style={{ width: `${emiMetrics.interestSharePct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600">
                  <span>Principal {emiMetrics.principalSharePct}%</span>
                  <span>Interest {emiMetrics.interestSharePct}%</span>
                </div>
              </div>

              <dl className="divide-y divide-slate-200 text-xs pt-1">
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-slate-600">Loan Principal</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatINR(emiMetrics.principal, false)}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-slate-600">Total Interest ({tenureYears} yrs)</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatINR(emiMetrics.totalInterest, false)}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-slate-600">Total Loan Repayment</dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(emiMetrics.totalPayable, false)}
                  </dd>
                </div>
              </dl>

              {onRequestLoanAssistance && (
                <button
                  type="button"
                  onClick={() =>
                    onRequestLoanAssistance(
                      `Home Loan Assistance Request — Property Value ${formatINR(propertyPrice, false)}, Loan ${formatINR(emiMetrics.principal, false)} for ${tenureYears} yrs @ ~${interestRate.toFixed(1)}% (Est. EMI ₹${emiMetrics.monthlyEmi.toLocaleString('en-IN')}/mo).`
                    )
                  }
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-xs sm:text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Landmark className="w-4 h-4" />
                  <span>Request Home Loan Sanction Support</span>
                </button>
              )}
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-lg border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Percent className="w-3 h-3 text-[#0F4C3A]" />
                    <span>Gross Rental Yield</span>
                  </div>
                  <div className="font-mono text-xl font-semibold text-[#0F4C3A] tabular-nums mt-1">
                    {yieldMetrics.grossYieldPct.toFixed(2)}%
                  </div>
                </div>
                <div className="bg-white rounded-lg border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <IndianRupee className="w-3 h-3 text-[#0F4C3A]" />
                    <span>Annual Rent</span>
                  </div>
                  <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-1">
                    {formatINR(yieldMetrics.annualRent, false)}
                  </div>
                </div>
              </div>

              <dl className="divide-y divide-slate-200 text-xs">
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-slate-600">
                    Est. Stamp Duty ({yieldMetrics.stampPct}%)
                  </dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatINR(yieldMetrics.stampDutyAmount, false)}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-slate-600">
                    Est. Registration ({yieldMetrics.guide.registrationPct}%)
                  </dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatINR(yieldMetrics.registrationAmount, false)}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-slate-600">All-In Acquisition Cost</dt>
                  <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(yieldMetrics.totalAcquisitionCost, false)}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-slate-600">Est. Net Yield (after ~10% upkeep)</dt>
                  <dd className="font-mono font-medium text-[#0F4C3A] tabular-nums">
                    {yieldMetrics.netYieldOnAcquisitionPct.toFixed(2)}% p.a.
                  </dd>
                </div>
                {yieldMetrics.paybackYears > 0 && (
                  <div className="py-2 flex items-center justify-between gap-2">
                    <dt className="text-slate-600">Simple Rent Payback</dt>
                    <dd className="font-mono font-medium text-slate-900 tabular-nums">
                      ~{yieldMetrics.paybackYears.toFixed(1)} yrs
                    </dd>
                  </div>
                )}
              </dl>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
