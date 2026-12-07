import type { InputQuestion } from '../types/curriculum';

/**
 * Safely evaluates numeric/math expressions like:
 * "1/5", "0,25", "439/75", "9*e^-6.5", "4e^-3", "e^-3", "sqrt(2)/2", "18.36", "3/8"
 * Returns NaN if expression contains unresolved variables.
 */
export function tryEvaluateNumeric(raw: string): number {
  let s = raw.trim().toLowerCase();
  if (!s) return Number.NaN;

  // Replace Spanish decimal commas ONLY between digits
  s = s.replace(/(\d),(\d)/g, '$1.$2');
  // Remove spaces and LaTeX wrapping
  s = s.replace(/[\s$]/g, '');
  // Normalize unicode math symbols
  s = s
    .replace(/−|–|—/g, '-')
    .replace(/×|·/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/π/g, 'pi')
    .replace(/√\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√(\d+(\.\d+)?)/g, 'sqrt($1)')
    .replace(/%/g, '/100');

  // Convert common LaTeX constructs
  s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
  s = s.replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)');
  s = s.replace(/\\pi/g, 'pi');
  s = s.replace(/e\^\{([^}]+)\}/g, 'exp($1)');
  s = s.replace(/e\^\(([^)]+)\)/g, 'exp($1)');
  s = s.replace(/e\^(-?\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)/g, 'exp($1)');

  // Implicit multiplication: 9exp(-6.5) -> 9*exp(-6.5), 2pi -> 2*pi, 2(3) -> 2*(3)
  s = s.replace(/(\d)(pi|sqrt|exp|ln|log|\()/g, '$1*$2');
  s = s.replace(/(\))(\d|pi|sqrt|exp|\()/g, '$1*$2');

  // Caret exponentiation
  s = s.replace(/\^/g, '**');

  const expr = s
    .replace(/\bpi\b/g, 'Math.PI')
    .replace(/\bexp\b/g, 'Math.exp')
    .replace(/\bsqrt\b/g, 'Math.sqrt')
    .replace(/\bln\b/g, 'Math.log')
    .replace(/\blog\b/g, 'Math.log10')
    .replace(/\be\b/g, 'Math.E');

  const stripped = expr.replace(/Math\.(PI|E|exp|sqrt|log|log10)/g, '');
  if (!/^[0-9.+\-*/()]+$/.test(stripped)) {
    return Number.NaN;
  }

  try {
    const fn = new Function(`"use strict"; return (${expr});`);
    const val = fn();
    return typeof val === 'number' && Number.isFinite(val) ? val : Number.NaN;
  } catch {
    return Number.NaN;
  }
}

export function normalizeSymbolic(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[\s$]/g, '')
    .replace(/\\left|\\right/g, '')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/\\operatorname\{([^}]+)\}/g, '$1')
    .replace(/\\lambda/g, 'lambda')
    .replace(/\\mu/g, 'mu')
    .replace(/\\sigma/g, 'sigma')
    .replace(/\\tau/g, 'tau')
    .replace(/\\omega/g, 'w')
    .replace(/\\pi/g, 'pi')
    .replace(/\\phi/g, 'phi')
    .replace(/\\rho/g, 'rho')
    .replace(/\\min/g, 'min')
    .replace(/\\infty/g, 'inf')
    .replace(/λ/g, 'lambda')
    .replace(/μ/g, 'mu')
    .replace(/σ/g, 'sigma')
    .replace(/τ/g, 'tau')
    .replace(/ω/g, 'w')
    .replace(/π/g, 'pi')
    .replace(/φ|Φ/g, 'phi')
    .replace(/ρ/g, 'rho')
    .replace(/∞/g, 'inf')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/−|–|—/g, '-')
    .replace(/×|·/g, '*')
    .replace(/\{([^{}]+)\}/g, '$1')
    .replace(/\*\*/g, '^');
}

export function gradeInputQuestion(question: InputQuestion, userInput: string): boolean {
  const trimmed = userInput.trim();
  if (!trimmed) return false;

  const normUser = normalizeSymbolic(trimmed);
  for (const accepted of question.acceptedAnswers) {
    if (normalizeSymbolic(accepted) === normUser) {
      return true;
    }
    const noMulAcc = normalizeSymbolic(accepted).replace(/\*/g, '');
    const noMulUser = normUser.replace(/\*/g, '');
    if (noMulAcc.length >= 2 && noMulAcc === noMulUser) {
      return true;
    }
  }

  const userNum = tryEvaluateNumeric(trimmed);
  if (!Number.isNaN(userNum)) {
    const tol = question.tolerance ?? 0.005;
    if (question.numericAnswer !== undefined) {
      if (Math.abs(userNum - question.numericAnswer) <= tol) {
        return true;
      }
      if (Math.abs(question.numericAnswer) > 50) {
        const relTol = Math.abs(question.numericAnswer) * 0.005;
        if (Math.abs(userNum - question.numericAnswer) <= Math.max(tol, relTol)) {
          return true;
        }
      }
    }
    for (const accepted of question.acceptedAnswers) {
      const accNum = tryEvaluateNumeric(accepted);
      if (!Number.isNaN(accNum) && Math.abs(userNum - accNum) <= tol) {
        return true;
      }
    }
  }

  return false;
}
