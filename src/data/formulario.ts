import type { FormulaSection } from '../types/curriculum';

/**
 * Formulario Oficial del EX2 (1EST20 PUCP · Prof. María Luisa Montero Díaz)
 * Extraído fielmente de las páginas 3–4 y 8–9 de EX2's_enunciados.pdf.
 */
export const OFFICIAL_EX2_FORMULARIO: FormulaSection[] = [
  {
    id: 'distribuciones',
    title: '1. Distribuciones Oficiales del Formulario EX2',
    subtitle: 'Ley de probabilidad / densidad, Media y Varianza',
    items: [
      {
        label: 'Proceso de Bernoulli',
        formula: '$$P(X=1)=p, \\qquad P(X=0)=1-p$$',
        extra: 'Media: $\\mu = p$ · Varianza: $\\sigma^2 = p(1-p)$',
      },
      {
        label: 'Distribución Binomial: $X \\sim B(n, p)$',
        formula: '$$P_X(k) = \\binom{n}{k} p^k (1-p)^{n-k}, \\quad k = 0,1,2,\\dots,n$$',
        extra: 'Media: $np$ · Varianza: $np(1-p)$',
      },
      {
        label: 'Pascal o Binomial Negativa: $X \\sim BN(r, p)$',
        formula: '$$P_X(k) = \\binom{k-1}{r-1} (1-p)^{k-r} p^r, \\quad k = r, r+1, r+2, \\dots$$',
        extra: 'Media: $\\dfrac{r}{p}$ · Varianza: $\\dfrac{r(1-p)}{p^2}$. Para $r=1$ es Geométrica: $E[T_1]=\\dfrac{1}{p}$.',
      },
      {
        label: 'Distribución de Poisson: $X \\sim P(\\lambda = wt)$',
        formula: '$$P_X(x) = \\frac{\\lambda^x e^{-\\lambda}}{x!}, \\quad x = 0,1,2,\\dots$$',
        extra: 'Media: $\\lambda$ · Varianza: $\\lambda$',
      },
      {
        label: 'Distribución Normal: $X \\sim N(\\mu, \\sigma^2)$',
        formula: '$$f_X(x) = \\frac{1}{\\sqrt{2\\pi\\sigma^2}}\\, e^{-\\frac{1}{2\\sigma^2}(x-\\mu)^2}$$',
        extra: 'Media: $\\mu$ · Varianza: $\\sigma^2$. Estandarización: $Z = \\dfrac{X-\\mu}{\\sigma} \\sim N(0,1)$.',
      },
      {
        label: 'Distribución Exponencial: $X \\sim \\exp(\\beta)$',
        formula: '$$f_X(x) = \\beta e^{-\\beta x}\\; (x \\ge 0), \\qquad F_X(x) = 1 - e^{-\\beta x}$$',
        extra: 'Media: $\\dfrac{1}{\\beta}$ · Varianza: $\\dfrac{1}{\\beta^2}$. Cola: $P(X > t) = e^{-\\beta t}$.',
      },
      {
        label: 'Distribución Gamma: $X \\sim \\Gamma(\\alpha, \\beta)$',
        formula: '$$f_X(x) = \\frac{1}{\\Gamma(\\alpha)} \\beta^{\\alpha} x^{\\alpha-1} e^{-\\beta x}\\; (x > 0), \\quad \\Gamma(n) = (n-1)!$$',
        extra: 'Media: $\\dfrac{\\alpha}{\\beta}$ · Varianza: $\\dfrac{\\alpha}{\\beta^2}$. Tiempo al $k$-ésimo arribo Poisson($\\lambda$): $T_k \\sim \\Gamma(k, \\lambda)$.',
      },
      {
        label: 'Normal Bivariada — Distribuciones Condicionales',
        formula: '$$X \\mid (Y=y) \\sim N\\!\\left(\\mu_X + \\rho_{XY}\\frac{\\sigma_X}{\\sigma_Y}(y-\\mu_Y),\\; \\sigma_X^2(1-\\rho_{XY}^2)\\right)$$',
        extra: 'Equivalente: $E[X \\mid Y=y] = \\mu_X + \\dfrac{\\operatorname{Cov}(X,Y)}{\\operatorname{Var}(Y)}(y-\\mu_Y)$. En Normal Bivariada, $\\operatorname{Cov}(X,Y)=0 \\iff X \\perp Y$.',
      },
    ],
  },
  {
    id: 'covarianza',
    title: '2. Correlación, Varianza y Covarianza',
    items: [
      {
        label: 'Coeficiente de Correlación y Covarianza',
        formula: '$$\\rho_{XY} = \\frac{\\operatorname{Cov}(X,Y)}{\\sigma_X \\sigma_Y}, \\qquad \\operatorname{Cov}(X,Y) = E[XY] - E[X]E[Y]$$',
      },
      {
        label: 'Varianza de una Combinación Lineal',
        formula: '$$\\operatorname{Var}\\!\\left(a_0 + \\sum_{i=1}^n a_i X_i\\right) = \\sum_{i=1}^n a_i^2 \\operatorname{Var}(X_i) + 2\\sum_{i}\\sum_{j>i} a_i a_j \\operatorname{Cov}(X_i, X_j)$$',
      },
      {
        label: 'Bilinealidad de la Covarianza',
        formula: '$$\\operatorname{Cov}\\!\\left(a_0 + \\sum_{i=1}^n a_i X_i,\\; b_0 + \\sum_{j=1}^m b_j Y_j\\right) = \\sum_{i=1}^n \\sum_{j=1}^m a_i b_j \\operatorname{Cov}(X_i, Y_j)$$',
      },
      {
        label: 'Autocorrelación y Autocovarianza',
        formula: '$$R_X(t_1, t_2) = E[X(t_1)X(t_2)], \\qquad C_X(\\tau) = R_X(\\tau) - \\mu_X^2$$',
        extra: 'Clave EX2: si $\\mu_X \\neq 0$, siempre resta $\\mu_X^2$ antes de calcular varianzas y covarianzas.',
      },
    ],
  },
  {
    id: 'procesos',
    title: '3. Estacionariedad, TLC, Wiener y Multivariada',
    items: [
      {
        label: 'Proceso Fuertemente Estacionario (SSS)',
        formula: '$$(X_{t_1},\\dots,X_{t_k}) \\stackrel{d}{=} (X_{t_1+\\tau},\\dots,X_{t_k+\\tau}) \\quad \\forall k, t_i, \\tau$$',
        extra: 'SSS + $E[X_t^2] < \\infty \\implies$ WSS. Sin 2.º momento finito (ej. Cauchy) NO implica WSS.',
      },
      {
        label: 'Proceso Débilmente Estacionario (WSS)',
        formula: '$$\\mu_X(t) = M\\text{ (cte.)}, \\qquad R_X(t, t+\\tau) = r_X(\\tau)$$',
        extra: 'En un **Proceso Gaussiano**, WSS $\\iff$ SSS.',
      },
      {
        label: 'Teorema del Límite Central (TLC)',
        formula: '$$\\sum_{i=1}^n X_i \\approx N(n\\mu,\\; n\\sigma^2) \\quad (n \\text{ grande})$$',
        extra: 'Para $X_i$ i.i.d. con media $\\mu$ y varianza $\\sigma^2$ finita.',
      },
      {
        label: 'Proceso de Wiener (Movimiento Browniano)',
        formula: '$$W_0 = 0, \\quad E[W_t] = 0, \\quad (W_{t_2}-W_{t_1}) \\sim N(0, \\sigma^2(t_2-t_1))$$',
        extra: 'Incrementos independientes y estacionarios. Autocorrelación: $R_W(t_1, t_2) = \\sigma^2 \\min(t_1, t_2)$.',
      },
      {
        label: 'Sistemas Lineales Invariantes (SLI) y Ergodicidad',
        formula: '$$Y(t) = \\int_{-\\infty}^{\\infty} x(t-\\tau)h(\\tau)\\,d\\tau$$',
        extra: 'Media temporal: $\\lim_{T\\to\\infty}\\frac{1}{2T}\\int_{-T}^T X(u)\\,du = E[X_t]$.',
      },
    ],
  },
  {
    id: 'identidades',
    title: '4. Identidades Trigonométricas e Integrales (Pág. 4 EX2)',
    items: [
      {
        label: 'Suma y Diferencia de Ángulos',
        formula: '$$\\cos(x \\pm y) = \\cos x \\cos y \\mp \\operatorname{sen} x \\operatorname{sen} y$$',
        extra: '$\\operatorname{sen}(x \\pm y) = \\operatorname{sen} x \\cos y \\pm \\cos x \\operatorname{sen} y$',
      },
      {
        label: 'Producto a Suma (clave en procesos armónicos)',
        formula: '$$\\cos x \\cos y = \\frac{1}{2}[\\cos(x-y) + \\cos(x+y)]$$',
        extra: '$\\operatorname{sen} x \\operatorname{sen} y = \\frac{1}{2}[\\cos(x-y) - \\cos(x+y)]$, $\\;\\operatorname{sen} x \\cos y = \\frac{1}{2}[\\operatorname{sen}(x-y) + \\operatorname{sen}(x+y)]$',
      },
      {
        label: 'Integral por Partes (Exponencial)',
        formula: '$$\\int x^n e^{cx}\\,dx = \\frac{1}{c}x^n e^{cx} - \\frac{n}{c}\\int x^{n-1} e^{cx}\\,dx$$',
      },
    ],
  },
];
