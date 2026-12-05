// Catálogo de lo que un lugar puede ofrecer. Lo usan el mapa, la ficha y el formulario de comercios.
export const FEATURES = [
  { key: 'entrada', label: 'Entrada sin escalones', help: 'Se entra a nivel o con rampa, sin escalones.', need: 'motriz' },
  { key: 'rampa', label: 'Rampa', help: 'Rampa fija o móvil en la entrada.', need: 'motriz' },
  { key: 'puerta_ancha', label: 'Puerta ancha (80 cm o más)', help: 'Pasa una silla de ruedas sin problema.', need: 'motriz' },
  { key: 'bano', label: 'Baño adaptado', help: 'Con barras, espacio de giro y puerta ancha.', need: 'motriz' },
  { key: 'estacionamiento', label: 'Estacionamiento reservado', help: 'Lugar señalizado para personas con discapacidad.', need: 'motriz' },
  { key: 'circulacion', label: 'Pasillos libres', help: 'Se puede circular en silla sin mover cosas.', need: 'motriz' },
  { key: 'braille', label: 'Carta o señalética en braille', help: 'Menú, precios o carteles en braille.', need: 'visual' },
  { key: 'contraste', label: 'Señalética de alto contraste', help: 'Carteles grandes y fáciles de leer.', need: 'visual' },
  { key: 'perro_guia', label: 'Acepta perros guía y de asistencia', help: 'Ley 26.858.', need: 'visual' },
  { key: 'lsa', label: 'Atención en Lengua de Señas (LSA)', help: 'Alguien del equipo sabe LSA o hay videollamada con intérprete.', need: 'auditiva' },
  { key: 'aro', label: 'Aro magnético', help: 'Para personas con audífonos.', need: 'auditiva' },
  { key: 'escrito', label: 'Atención por escrito o WhatsApp', help: 'Se puede pedir o consultar por texto.', need: 'auditiva' },
  { key: 'silencioso', label: 'Horario silencioso / amigable TEA', help: 'Sin música y con luces bajas en algún horario.', need: 'intelectual' },
  { key: 'lectura_facil', label: 'Información en lectura fácil o pictogramas', help: 'Carta, precios o indicaciones simples.', need: 'intelectual' },
  { key: 'capacitado', label: 'Personal capacitado en discapacidad', help: 'El equipo hizo alguna capacitación.', need: 'todas' },
  { key: 'prioridad', label: 'Atención prioritaria', help: 'Sin hacer fila.', need: 'todas' },
];

export const NEEDS = {
  motriz: 'Movilidad reducida',
  visual: 'Visual',
  auditiva: 'Auditiva',
  intelectual: 'Intelectual / TEA',
  todas: 'Para todos',
};

export const RUBROS = [
  'Almacén / supermercado', 'Farmacia', 'Bar / restaurante / café', 'Salud', 'Banco / pagos',
  'Ropa / calzado', 'Educación', 'Cultura / recreación', 'Deporte', 'Servicios', 'Organismo público', 'Otro',
];

export const REPORT_TYPES = [
  'Rampa rota o faltante', 'Vereda intransitable', 'Auto en rampa', 'Semáforo sin sonido',
  'Baño accesible cerrado', 'Colectivo sin rampa',
];
