# BoletaScan 2.0

Escáner de boletas para uso personal. Procesa varias fotos o páginas de PDF en el navegador y descarga un único libro de Excel. El HTML incluye el lector de imágenes en español, las fuentes, el lector de QR y el de PDF.

## Empezar

1. Abre el archivo **index.html** en Chrome o Edge actualizado. En una computadora puedes hacerlo con doble clic. En un teléfono es más práctico usar el enlace de GitHub Pages.
2. Pulsa **Probar con ejemplos** para leer dos imágenes ficticias. El total esperado es S/ 61.40. Pulsa **Vaciar lote** antes de comenzar con tus compras.
3. Elige varias fotos JPG, PNG o WebP, o uno o más PDF. También puedes arrastrarlos o usar **Tomar foto**. La cámara requiere permiso y depende del navegador. Si el teléfono guarda fotos en HEIC y el navegador no las lee, conviértelas a JPG.
4. Usa una boleta por foto o página. Toma la foto de frente, con buena luz y sin recortar la fecha, el encabezado, el total o el código QR. Evita reflejos, pliegues y fondos que ocupen demasiado espacio.
5. Abre cada boleta. En **Productos** verifica el nombre, la categoría, la cantidad, la unidad, el precio, el bruto y el descuento de cada línea. El bruto es el importe antes de la promoción. Introduce el descuento como número positivo. Al editar cantidad o precio, se recalcula el bruto. Puedes corregirlo directamente.
6. Si faltan líneas, pulsa **Agregar producto** o corrige el texto en **Corregir texto y volver a extraer productos**. Una línea como «2 LECHE ENTERA 4.50 9.00» identifica cantidad, producto, precio e importe. Volver a extraer sustituye la lista de líneas cuando confirmas.
7. Revisa los campos señalados. La aplicación puede calcular un valor si dispone de información suficiente. En **Datos de la boleta** comprueba comercio, RUC, número, fecha, tipo de comercio, moneda, IGV y total. Un QR compatible ayuda con la cabecera. La foto y el texto del PDF proporcionan los artículos. **Releer** intenta de nuevo con otros niveles de contraste y reemplaza las correcciones del formulario salvo la nota.
8. Pulsa **Guardar**. Si el importe de la boleta y el detalle no coinciden, verás la diferencia. Confirma los datos calculados solo después de compararlos con la imagen. La coincidencia de los importes por sí sola no garantiza que se hayan leído bien las cantidades o los nombres.
9. Pulsa **Descargar Excel** y comprueba el archivo antes de cerrar. Si la lectura fue parcial, puedes exportar aun con datos faltantes. Las filas que requieren revisión se identifican en el libro.

## Comprender el Excel

- **Boletas** muestra una fila por comprobante con su importe, número de líneas, suma bruta, descuentos, neto y diferencia. Si falta el total, el campo de diferencia queda vacío. Si no se detectaron líneas, queda pendiente el total de la boleta.
- **Detalle** enlaza cada artículo con el número impreso, la fecha, la tienda y un identificador de lote. Los productos repetidos se conservan en líneas independientes para que cada promoción permanezca asociada a su artículo.
- **Categorías** agrupa las líneas identificadas por categoría de producto y moneda. Un descuento global se registra por separado cuando se identifica como tal.
- **Comercios** resume el importe de las boletas por tienda y moneda, junto con los descuentos, el neto identificado y las diferencias.

No sumes entre sí las cuatro hojas. Son distintas vistas del mismo gasto. El IGV informativo no se suma de nuevo. Si falta un artículo o el total, los resúmenes pueden diferir. Los duplicados se incluyen si no los eliminas. Las categorías son sugerencias locales basadas en palabras del producto y en algunos casos en el comercio. Elige la categoría correcta si se muestra Otros o si la sugerencia es incorrecta.

Para agregar nuevas categorías, comercios o líneas al resumen, edita los datos en la aplicación y vuelve a exportar. Las fórmulas del Excel se generan para el lote y los grupos existentes al descargar.

## Publicación en GitHub Pages

1. Entra en [GitHub](https://github.com/new) y crea un repositorio público, por ejemplo **boletascan**. Puedes inicializarlo con un README.
2. En **Add file → Upload files**, sube únicamente **index.html** a la raíz del repositorio. Confirma con **Commit changes**. El nombre debe quedar en minúsculas y sin sufijos.
3. En **Settings → Pages → Build and deployment**, selecciona **Deploy from a branch**. Elige **main**, carpeta **/ (root)** y pulsa **Save**.
4. Cuando GitHub termine la publicación, abre **Visit site**. La dirección habitual es https://TU-USUARIO.github.io/boletascan/ con tu usuario real.

El repositorio y el sitio son públicos. Mantén fuera tus comprobantes, hojas de cálculo y cualquier otro documento personal. Para actualizar la aplicación basta con reemplazar el HTML. Consulta la [guía oficial de GitHub Pages](https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Privacidad y límites

La aplicación conserva el lote temporalmente en la memoria de la pestaña. No utiliza cuentas, bases de datos, almacenamiento persistente del navegador, analítica ni servicios de reconocimiento remotos. El navegador descarga la aplicación al visitar GitHub Pages. GitHub puede registrar la visita, como explica en su [documentación](https://docs.github.com/es/pages/getting-started-with-github-pages/what-is-github-pages). La página impide conexiones externas de la aplicación mediante su política de contenido. Puedes usar la copia descargada en una computadora sin conexión.

Al recargar o cerrar la página pierdes el lote. Los documentos originales y el Excel descargado quedan donde los guardaste. El libro incluye nombres de archivos, notas y datos del comprobante. No incorpora imágenes ni el texto íntegro reconocido.

La lectura es aproximada. Está orientada a boletas peruanas, con soles por defecto, y admite USD. Si reconoce un QR compatible da prioridad a sus datos. No consulta SUNAT ni verifica la autenticidad del documento. Los duplicados se identifican por emisor y número. Los PDF con contraseña, formatos especiales y fotos borrosas pueden fallar. En equipos con poca memoria, usa lotes más pequeños. Usa una boleta por imagen o página. Los formatos de varias columnas, impresiones borrosas y descuentos que abarcan varios artículos requieren revisión. La lectura puede tardar más cuando el motor prueba una segunda versión de la imagen.

## Para modificar el código

La carpeta src contiene los archivos editables. El archivo de la raíz está listo para publicar. Para generar otra versión desde el código fuente se necesitan Node.js 22.13 o posterior, npm y Python 3.10 o posterior. Desde esta carpeta ejecuta los siguientes comandos en orden.

    npm ci --ignore-scripts
    npm test
    python build.py

En sistemas que lo requieran usa python3. El resultado queda en dist/index.html. Reemplaza el archivo de la raíz por esa versión para publicarla. Las dependencias solo se instalan para reconstruir la aplicación. Sus licencias están incluidas en **Cómo funciona → Software y licencias**.
