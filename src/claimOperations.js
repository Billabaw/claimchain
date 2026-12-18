// Illustrative policies for the educational demo. Amounts are in INR.
export const DEMO_POLICIES = {
  'HLC-238094': { type: 'Health', limit: 200000, deductible: 5000 },
  'MTR-721842': { type: 'Motor', limit: 150000, deductible: 3000 },
  'TRV-546210': { type: 'Travel', limit: 25000, deductible: 1000 },
  'LIF-310001': { type: 'Life', limit: 1000000, deductible: 0 },
  'PRP-310001': { type: 'Property', limit: 500000, deductible: 10000 },
}

export const INVESTIGATORS = ['Meera Shah', 'Arjun Rao', 'Neha Nair']

export function assessClaim(claim) {
  const policy = DEMO_POLICIES[claim.policyNumber?.trim().toUpperCase()]
  const matches = Boolean(policy && policy.type === claim.insuranceType)
  const reasons = []
  let score = 0
  if (!matches) {
    score += 45
    reasons.push('Policy number or insurance type could not be matched.')
  }
  if (claim.claimAmount >= 100000) {
    score += 25
    reasons.push('Claim amount is at least ₹1,00,000.')
  }
  if (matches && claim.claimAmount > policy.limit) {
    score += 25
    reasons.push('Claim exceeds the policy limit.')
  }
  if (!claim.description?.trim() || claim.description.trim().length < 30) {
    score += 15
    reasons.push('The claim description needs more detail.')
  }
  const risk = score >= 50 ? 'High' : score >= 25 ? 'Medium' : 'Low'
  const coveredAmount = matches ? Math.min(claim.claimAmount, policy.limit) : 0
  const deduction = matches ? Math.min(coveredAmount, policy.deductible) : 0
  return {
    policy: matches ? policy : null,
    score,
    risk,
    reasons,
    coveredAmount,
    deduction,
    proposedPayout: coveredAmount - deduction,
  }
}
