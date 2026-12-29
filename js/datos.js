// Datos fijos: perfil, músculos y rutina precargada. Todo lo de acá se puede editar desde la app.

export const MUSCULOS = ['Pecho', 'Espalda', 'Hombro lateral', 'Hombro posterior', 'Bíceps', 'Tríceps', 'Abdomen'];
export const RANGO_SERIES = { min: 12, max: 20 };

export const EQUIPOS = {
  barra: 'Barra',
  maquina: 'Máquina',
  polea: 'Polea',
  mancuerna: 'Mancuernas',
  corporal: 'Peso corporal',
};

export const MEDIDAS = [
  { id: 'peso', nombre: 'Peso', unidad: 'kg', min: 30, max: 250 },
  { id: 'cintura', nombre: 'Cintura', unidad: 'cm', ayuda: 'A la altura del ombligo', min: 40, max: 200 },
  { id: 'cuello', nombre: 'Cuello', unidad: 'cm', ayuda: 'Debajo de la nuez', min: 20, max: 70 },
  { id: 'hombros', nombre: 'Hombros', unidad: 'cm', ayuda: 'Contorno en lo más ancho', min: 70, max: 200 },
  { id: 'pecho', nombre: 'Pecho', unidad: 'cm', min: 60, max: 200 },
  { id: 'brazoR', nombre: 'Brazo relajado', unidad: 'cm', min: 15, max: 70 },
  { id: 'brazoF', nombre: 'Brazo flexionado', unidad: 'cm', min: 15, max: 70 },
];

export const POSES = [
  { id: 'frente', nombre: 'Frente' },
  { id: 'perfil', nombre: 'Perfil' },
  { id: 'espalda', nombre: 'Espalda' },
];

export const CONFIG_INICIAL = {
  // Se completan en el teléfono: el código es público y no lleva datos personales.
  nacimiento: null,
  altura: null,
  pesoInicial: null,
  grasaInicial: '',
  actividad: 'baja tirando a moderada',
  piernas: 'no entreno piernas, juego al fútbol',
  objetivo: 'recomposición: espalda en V (hombros y dorsal), más brazo y marcar el abdomen',
  kcal: 2200,
  proteina: 140,
  descansoCompuesto: 150,
  descansoAislado: 90,
  pasoBarra: 2.5,
  pasoMancuerna: 2.5,
  ultimoBackup: null,
};

// Perfil inventado para los datos de ejemplo y las pruebas.
export const CONFIG_EJEMPLO = { ...CONFIG_INICIAL, nacimiento: '2000-01-01', altura: 175, pesoInicial: 71, grasaInicial: '15 %' };

const ej = (id, nombre, musculo, equipo, tipo) => ({ id, nombre, musculo, equipo, tipo });
const it = (exId, series, min, max, kg = null) => ({ exId, series, min, max, kg });

export function rutinaInicial() {
  const lista = [
    ej('press-inclinado', 'Press inclinado con barra', 'Pecho', 'barra', 'compuesto'),
    ej('peck-deck', 'Peck deck', 'Pecho', 'maquina', 'aislado'),
    ej('press-militar', 'Press militar con mancuernas', 'Hombro lateral', 'mancuerna', 'compuesto'),
    ej('vuelo-lateral', 'Vuelo lateral', 'Hombro lateral', 'mancuerna', 'aislado'),
    ej('press-frances', 'Press francés barra W', 'Tríceps', 'barra', 'aislado'),
    ej('elevacion-piernas', 'Elevaciones de piernas colgado', 'Abdomen', 'corporal', 'aislado'),
    ej('jalon', 'Jalón en máquina', 'Espalda', 'maquina', 'compuesto'),
    ej('remo-t', 'Remo en T', 'Espalda', 'barra', 'compuesto'),
    ej('pull-over', 'Pull over unilateral', 'Espalda', 'polea', 'aislado'),
    ej('curl-scott', 'Curl Scott barra W', 'Bíceps', 'barra', 'aislado'),
    ej('crunch', 'Crunch en el piso', 'Abdomen', 'corporal', 'aislado'),
    ej('pecho-plano', 'Pecho plano con mancuernas', 'Pecho', 'mancuerna', 'compuesto'),
    ej('fondos', 'Fondos', 'Tríceps', 'corporal', 'compuesto'),
    ej('triceps-polea', 'Tríceps en polea', 'Tríceps', 'polea', 'aislado'),
    ej('dominadas', 'Dominadas', 'Espalda', 'corporal', 'compuesto'),
    ej('remo-mancuerna', 'Remo con mancuerna a una mano', 'Espalda', 'mancuerna', 'compuesto'),
    ej('pajaros', 'Pájaros con mancuernas', 'Hombro posterior', 'mancuerna', 'aislado'),
    ej('curl-martillo', 'Curl martillo', 'Bíceps', 'mancuerna', 'aislado'),
  ];
  return {
    ejercicios: Object.fromEntries(lista.map(e => [e.id, e])),
    // dow: 1 = lunes … 7 = domingo
    dias: [
      { id: 'A', nombre: 'Pecho, hombro, tríceps', dow: 1, items: [
        it('press-inclinado', 4, 6, 8, 60), it('peck-deck', 3, 8, 10, 35), it('press-militar', 3, 8, 10),
        it('vuelo-lateral', 4, 10, 12, 10), it('press-frances', 4, 8, 10, 20), it('elevacion-piernas', 3, 10, 10)] },
      { id: 'B', nombre: 'Espalda, bíceps', dow: 2, items: [
        it('jalon', 4, 8, 8, 75), it('remo-t', 3, 8, 10), it('pull-over', 3, 8, 10, 15),
        it('curl-scott', 5, 8, 10, 20), it('vuelo-lateral', 3, 10, 12, 10), it('crunch', 3, 15, 15)] },
      { id: 'C', nombre: 'Pecho, hombro, tríceps', dow: 4, items: [
        it('pecho-plano', 4, 8, 10, 22.5), it('fondos', 3, 6, 10), it('peck-deck', 3, 10, 10, 35),
        it('vuelo-lateral', 4, 10, 12, 10), it('triceps-polea', 4, 10, 10, 30), it('elevacion-piernas', 3, 10, 10)] },
      { id: 'D', nombre: 'Espalda, bíceps', dow: 5, items: [
        it('dominadas', 4, 6, 10), it('remo-mancuerna', 3, 8, 10), it('pajaros', 3, 12, 15),
        it('curl-martillo', 5, 8, 10), it('vuelo-lateral', 3, 10, 12, 10), it('crunch', 3, 15, 15)] },
    ],
  };
}
