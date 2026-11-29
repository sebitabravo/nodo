// Información legal, operativa y de privacidad de NODO (§2 y §9).
// Diseñada como si la Ley 21.719 ya rigiera (vigencia postergada al 15 de octubre de 2027
// por la Ley 21.855, con multas de hasta 20.000 UTM).
// Todo dato que depende de terceros o aún no se formaliza se marca como null (pendiente).

export interface SellerField {
  label: string;
  value: string | null;
  pendingReason?: string;
}

export const SELLER: readonly SellerField[] = [
  { label: "Nombre o razón social", value: null, pendingReason: "Pendiente de formalización" },
  { label: "RUT", value: null, pendingReason: "Pendiente de inicio de actividades" },
  { label: "Comuna", value: "Temuco, Región de La Araucanía" },
  { label: "Dirección comercial", value: null, pendingReason: "Pendiente de patente municipal" },
  { label: "Correo de contacto", value: null, pendingReason: "Pendiente (referencia en maqueta: hola@nodo.example)" },
];

export const APPLE_DISCLAIMER =
  "NODO no es distribuidor oficial de Apple. Mac, MacBook, Mac mini, iMac y macOS son marcas registradas de Apple Inc.";

export const PRIVACY_PRINCIPLES = [
  {
    title: "Datos mínimos necesarios",
    body: "Solo pedimos nombre y apellido, correo electrónico, RUT (para la boleta electrónica del SII), dirección de despacho (región, comuna, calle y número) y teléfono opcional para que el courier pueda ubicarte.",
  },
  {
    title: "Sin datos de tarjeta en NODO",
    body: "El pago se procesa fuera del sitio a través de Flow. NODO nunca ve, procesa ni almacena el número de tu tarjeta ni claves bancarias.",
  },
  {
    title: "Marketing solo con consentimiento y baja simple",
    body: "No enviamos correos promocionales por defecto. Si en el futuro activamos comunicaciones comerciales, requerirán consentimiento expreso e incluirán baja en un clic.",
  },
  {
    title: "Derechos de la persona titular (estándar Ley 21.719)",
    body: "Puedes pedir acceso, rectificación, supresión, oposición o portabilidad de tus datos personales escribiendo a nuestro canal de atención al cliente.",
  },
  {
    title: "Seguridad operativa",
    body: "Operamos con verificación en dos pasos (2FA) en todas las cuentas administrativas y respaldo mensual de registros como norma obligatoria, preparando la operación para la entrada en vigencia de la Ley 21.719 el 15 de octubre de 2027 (Ley 21.855, multas de hasta 20.000 UTM).",
  },
] as const;

export const PENDING_CHECKLIST: readonly {
  item: string;
  owner: string;
  detail: string;
}[] = [
  {
    item: "Cotización escrita del proveedor nacional (B2B)",
    owner: "Proveedor",
    detail: "Debe cumplir G1: costo ≤ $16.000 neto, factura, stock local y despacho ≤ 3 días hábiles.",
  },
  {
    item: "Tarifa y plazos reales de despacho por comuna",
    owner: "Courier / Proveedor",
    detail: "Sin tarifa oficial no se muestra monto fijo (referencia del plan: ~$4.000 + ~$218 en comisiones).",
  },
  {
    item: "Garantía comercial de TP-Link (2 años genéricos)",
    owner: "Proveedor / TP-Link",
    detail: "Solo se publicará como vigente si el proveedor la confirma por escrito; hoy rige la garantía legal de 6 meses.",
  },
  {
    item: "Fotos propias del hub y video de prueba en Mac real",
    owner: "NODO (con primera unidad)",
    detail: "Necesarios para pasar de «SEGÚN FICHA» a «PROBADO» con fecha y cumplir G2 (≥ 80 puntos).",
  },
  {
    item: "Reseñas de compradores verificados",
    owner: "Clientes reales",
    detail: "El módulo permanece vacío y marcado pendiente hasta tener pedidos reales atribuibles.",
  },
  {
    item: "Identidad legal del vendedor (nombre, RUT, dirección, correo)",
    owner: "NODO / SII / Municipalidad de Temuco",
    detail: "Sujeto a formalización tributaria y patente municipal (mínima $36.401/semestre, $92.459 con aseo según UTM dic 2026).",
  },
  {
    item: "Modelo exacto de emisión de boleta electrónica SII",
    owner: "Contador",
    detail: "Confirmar flujo con la herramienta gratuita del SII antes de abrir ventas reales.",
  },
  {
    item: "Conexión productiva de Flow y guardia de stock (n8n)",
    owner: "NODO / Flow",
    detail: "El checkout actual simula el pago y reporta stock desconocido hasta conectar ambos servicios.",
  },
  {
    item: "Política de quién paga el envío de vuelta en retracto",
    owner: "NODO (revisión legal)",
    detail: "Fijar plazo de reembolso y costo de retorno antes de publicar ventas reales.",
  },
  {
    item: "Verificación táctil en teléfono físico (iOS / Android a 390×844)",
    owner: "NODO (hardware real)",
    detail: "Validado en viewport móvil 390×844; falta prueba de tacto, teclado virtual y notch en equipo físico.",
  },
  {
    item: "Pauta de evaluación oficial del ramo (Evaluación N° 3)",
    owner: "Docente",
    detail: "Contraste final contra la rúbrica del curso de E-Commerce cuando esté disponible.",
  },
];
