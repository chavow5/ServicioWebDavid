# 💼 Sistema de Gestión Comercial y Servicios Web - David Ramirez

Suite web profesional para generar, gestionar e imprimir en tamaño **A4**:
1. **Catálogo de Servicios y Tarifas** (`servicios.html`) - Modelo de abonos mensuales, subida de proyecto y hosting SSL a 20 USD.
2. **Presupuestos Comerciales** (`index.html`) - Comprobante Tipo X con plantillas oficiales de 1 clic.
3. **Contratos de Servicios Web** (`contrato.html`) - Abono mensual, hosting, mantenimiento y propiedad intelectual.
4. **Recibos de Pago y Cobro** (`recibo.html`) - Control de mensualidades, setup inicial y sellos oficiales.

Desarrollada para **David Ramirez (CHAVO - Web Developer)**.

---

## ✨ Módulos Incluidos

### 1. 🗂️ Catálogo de Servicios Web (`servicios.html`)
- **Modelo de Negocio Mensual**: Subida de proyecto (setup inicial) + Abono mensual recurrente de mantenimiento y hosting.
- **Hosting Cloud con Certificado SSL**: Tarifa oficial preconfigurada a **20 USD**.
- **Servicios Oficiales**: Landing Page, Catálogo Digital, Ecommerce con WhatsApp, Tienda Nube, Software Personalizado y Excel Personalizado con Fórmulas ($40.000).
- **Generación en 1 Clic**: Botones directos para crear Presupuesto, Contrato o Recibo desde cada servicio.
- **Edición en Vivo**: Permite ajustar precios y textos guardándolos en el navegador.

### 2. 📋 Presupuestos Comerciales (`index.html`)
- **Comprobante Tipo X**: Encabezado tripartito con logo, letra "X", datos de emisor y cliente.
- **Plantillas Rápidas con 1 Clic**: Selector por modalidad (Subida + Abono mensual, solo abono o proyecto completo).
- **Cálculo de Seña / Anticipo**: 50% automático y saldo contra entrega.
- **Historial Seguro**: Base de datos local protegida por clave PIN (`1234`).

### 3. 📑 Contratos de Servicios Web (`contrato.html`)
- **Cláusulas Legales y Operativas**: Alcance de servicio, abono mensual, vencimiento, suspensión por falta de pago, rescisión y cláusula de entrega de código / buyout (3 cuotas).
- **Configuración de Página A4**: Ancho 210 mm, alto 297 mm, márgenes reglamentarios (2,5 cm) y tipografía Arial con interlineado legible.
- **Línea de Firma al Pie**: Modalidad de firma configurable (Solo Emisor o Desarrollador + Cliente).

### 4. 🧾 Recibos de Cobro y Servicios (`recibo.html`)
- **Comprobante de Pago Oficial**: Control de cantidad de meses, monto mensual y período liquidado.
- **Descuento por Monto Directo**: Descuenta el importe exacto ingresado (ej: $110 - $10 = $100).
- **Conversor a Letras en Español**: *"Son: Cien dólares con 00/100"*.
- **Sello Oficial**: Insignia verde de *"COBRADO / PAGADO"*.

---

## 🚀 Uso Local

Solo abrí cualquier archivo en el navegador:
- [servicios.html](servicios.html) -> Catálogo de Servicios y Tarifas
- [index.html](index.html) -> Generador de Presupuestos
- [contrato.html](contrato.html) -> Generador de Contratos
- [recibo.html](recibo.html) -> Generador de Recibos

O si usás un servidor local:
```bash
npx serve .
```

---

## ☁️ Publicación en Vercel

Configurado con `vercel.json` para despliegue inmediato y gratuito:
1. Conectá este repositorio en [Vercel](https://vercel.com).
2. Hacé clic en **Deploy**.
3. ¡Listo! Acceso inmediato desde cualquier dispositivo móvil o de escritorio.
