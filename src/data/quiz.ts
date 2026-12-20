export type TabId = 'inicio' | 'onda' | 'desfase' | 'paralelo' | 'potencia' | 'trifasica' | 'quiz';

export type QuizCategory = 'onda' | 'rlc' | 'paralelo' | 'potencia' | 'trifasica';

export interface QuizQuestion {
  cat: QuizCategory;
  q: string;
  opts: string[];
  ok: number;
  why: string;
  go?: { tab: TabId; preset?: string };
}

export const QUIZ_DATA: QuizQuestion[] = [
  {
    cat: 'onda',
    q: 'Te dan la corriente is(t) = √2 · sen(2π · 1000t) A. ¿Cuál es su valor eficaz (RMS) y su frecuencia?',
    opts: ['Ief = 1,414 A y f = 6283 Hz', 'Ief = 1,00 A y f = 1000 Hz (fasor: 1 ∠ 0° A)', 'Ief = 2,00 A y f = 500 Hz'],
    ok: 1,
    why: 'El número delante del seno es el valor MÁXIMO (√2 A). Dividiendo entre √2 obtienes Ief = 1 A exacto. Como ω = 2πf = 2π·1000, f = 1000 Hz (T = 1 ms).',
    go: { tab: 'onda', preset: 'imagen' },
  },
  {
    cat: 'rlc',
    q: 'Si el voltaje adelanta 35° a la corriente, ¿qué tipo de circuito es y qué le ocurre a la corriente?',
    opts: ['Inductivo: que V adelante 35° a I equivale a decir que I se retrasa 35° respecto a V (φ = +35°).', 'Capacitivo: siempre que algo adelanta es capacitivo.', 'Resistivo, porque es menor a 45°.'],
    ok: 0,
    why: 'Fíjate en el sujeto: en un circuito INDUCTIVO el voltaje adelanta y la corriente se retrasa. En uno CAPACITIVO ocurre lo inverso.',
    go: { tab: 'desfase', preset: 'RL' },
  },
  {
    cat: 'paralelo',
    q: 'Tienes VT = 360,5 ∠ −33,7° V e IT = 18,6 ∠ −7,16° A. Como ambos ángulos son negativos, ¿el circuito es inductivo o capacitivo?',
    opts: ['Inductivo, porque IT tiene ángulo negativo.', 'Capacitivo, porque −7,16° está más adelantado que −33,7° (φ = −26,5°).', 'No se puede saber sin poner VT a 0°.'],
    ok: 1,
    why: 'El signo aislado de IT depende de la referencia. Lo único que importa es φ = φV − φI = −33,7° − (−7,16°) = −26,5° < 0 ⇒ Capacitivo.',
    go: { tab: 'paralelo', preset: 'abc' },
  },
  {
    cat: 'potencia',
    q: 'Un motor monofásico de 230 V consume 3025 W con cos φ = 0,7. ¿Cómo calculas su corriente?',
    opts: ['I = 3025 / 230 = 13,15 A', 'I = (3025 · 0,7) / 230 = 9,21 A', 'I = 3025 / (230 · 0,7) = 18,79 A'],
    ok: 2,
    why: 'Los vatios (W) son potencia ACTIVA (P = V·I·cos φ). Al despejar I, el factor de potencia cos φ va en el denominador.',
    go: { tab: 'potencia', preset: 'taller' },
  },
  {
    cat: 'paralelo',
    q: 'En paralelo tienes rama 1 inductiva (XL = 30 Ω, |Z1| = 36 Ω) y rama 2 capacitiva (XC = 15 Ω, |Z2| = 18 Ω). ¿Qué carácter tiene el conjunto?',
    opts: ['Inductivo, porque 30 Ω es mayor que 15 Ω.', 'Capacitivo, porque la rama 2 tiene menor impedancia y absorbe más corriente reactiva.', 'Resistivo, porque se compensan.'],
    ok: 1,
    why: 'En paralelo ambas ramas ven el mismo voltaje; aquí la rama 2 tiene mucha menor impedancia y su componente reactiva domina el desfase total.',
    go: { tab: 'paralelo', preset: 'abc' },
  },
  {
    cat: 'paralelo',
    q: 'Una bobina (entre B y C) y un condensador (entre D y C) comparten el nodo C, pero tienen resistencias distintas arriba. ¿Tienen el mismo voltaje?',
    opts: ['Sí, porque ambos tocan C.', 'No: para estar en paralelo deben compartir AMBOS extremos.', 'Sí en módulo y en ángulo.'],
    ok: 1,
    why: 'Compartir un solo nodo no es estar en paralelo. En tu ejercicio A-B-C coincidieron en módulo (300 V) solo por proporción 2:3, pero sus ángulos diferían 67,4°.',
    go: { tab: 'paralelo', preset: 'abc' },
  },
  {
    cat: 'potencia',
    q: 'Con E = 125 ∠ 0° V e IT = 0,8 ∠ −87,84° A, ¿cuál es la potencia compleja ST correcta?',
    opts: ['ST = E · IT = 100 ∠ −87,84° VA', 'ST = E · IT* = 100 ∠ +87,84° VA', 'ST = IT · Zeq = 125 ∠ 0° VA'],
    ok: 1,
    why: 'Según Cap. 14.3.4 del libro, la potencia compleja siempre usa el conjugado S = V · I*, cambiando el signo del ángulo de I para que una carga inductiva tenga Q > 0.',
    go: { tab: 'paralelo', preset: 'fig141' },
  },
  {
    cat: 'paralelo',
    q: 'Si por la rama 1 circulan 10 A y por la rama 2 circulan 20 A en CA, ¿la corriente total IT vale 30 A?',
    opts: ['Sí, por la ley de nodos.', 'Solo si ambas ramas están en fase; con ángulos distintos, IT será menor a 30 A.', 'Siempre es mayor a 30 A.'],
    ok: 1,
    why: 'Kirchhoff en CA es una suma VECTORIAL (compleja). Sumar módulos escalares sobreestima la corriente real cuando hay desfase.',
    go: { tab: 'paralelo', preset: 'fig141' },
  },
  {
    cat: 'onda',
    q: '[Cap. 12.3.5] ¿Qué marca un voltímetro de CC conectado a un enchufe doméstico de 230 V CA y por qué?',
    opts: ['230 V, porque es su valor eficaz.', '325 V, porque capta la cresta.', '0 V, porque un medidor de CC mide el valor medio y la mitad positiva anula la negativa.'],
    ok: 2,
    why: 'En un ciclo completo de CA senoidal hay igual área positiva que negativa; el valor medio es cero. Necesitas modo CA.',
    go: { tab: 'onda', preset: 'red230' },
  },
  {
    cat: 'onda',
    q: '[Cap. 12.3.2] Un enchufe indica 230 V eficaces. ¿Qué tensión máxima debe soportar como mínimo el aislante del cable?',
    opts: ['230 V.', 'Unos 325 V, ya que Vmáx = 230 · √2.', '162,6 V.'],
    ok: 1,
    why: 'En cada cresta la tensión real llega a ±325 V; el aislante debe soportar ese valor máximo sin perforarse.',
    go: { tab: 'inicio' },
  },
  {
    cat: 'rlc',
    q: '[Cap. 12.5.2] Conectamos una bobina pura de 0,2 H a 125 V / 50 Hz y pasan 2 A. ¿Qué marca el vatímetro?',
    opts: ['250 W.', '0 W, porque toma energía prestada ¼ de ciclo y la devuelve al siguiente.', '62,8 W.'],
    ok: 1,
    why: 'En una bobina pura el desfase es 90°: P = V·I·cos 90° = 0 W. Solo intercambia potencia reactiva QL.',
    go: { tab: 'desfase', preset: 'L' },
  },
  {
    cat: 'rlc',
    q: '[Cap. 14.4.2 / Ej. 14.7] En resonancia serie (XL = XC = 141 Ω, R = 5 Ω, V = 50 V), ¿cuánto vale la tensión en L o C?',
    opts: ['25 V cada uno.', '50 V cada uno.', '1414 V cada uno (mucho mayor que la fuente), porque VL y VC están opuestas y se anulan.'],
    ok: 2,
    why: 'Al anularse las reactancias, I = V/R = 50/5 = 10 A y VL = VC = 141,4 · 10 = 1414 V.',
    go: { tab: 'desfase', preset: 'EJ147' },
  },
  {
    cat: 'trifasica',
    q: '[Cap. 15.3] Si en un cuadro trifásico mides 230 V entre una fase y el neutro, ¿cuánto medirás entre dos fases distintas?',
    opts: ['460 V (el doble).', '400 V (230 · √3 ≈ 398,4 V).', '230 V (la misma tensión).'],
    ok: 1,
    why: 'Las tensiones de fase están desfasadas 120°; al restarlas vectorialmente resulta Vc = √3 · Vs ≈ 1,732 · 230 ≈ 400 V.',
    go: { tab: 'trifasica', preset: 'red400Y' },
  },
  {
    cat: 'trifasica',
    q: '[Cap. 15.6] Tienes 3 resistencias idénticas. Si pasas de conectarlas en Estrella (Y) a conectarlas en Triángulo (Δ) a la misma red, ¿cómo cambia la potencia total?',
    opts: ['No cambia, porque son las mismas 3 resistencias.', 'Se divide entre 3.', 'Se multiplica exactamente por 3 (PΔ = 3 · PY).'],
    ok: 2,
    why: 'En Triángulo cada resistencia recibe √3 veces más tensión (Vc en vez de Vs), por lo que disipa (√3)² = 3 veces más potencia.',
    go: { tab: 'trifasica', preset: 'red400D' },
  },
];
