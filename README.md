# BoletaScan

Escáner de boletas para uso personal. Procesa varias fotos o páginas de PDF en el navegador y descarga un único libro de Excel. El HTML incluye el lector de imágenes en español, las fuentes, el lector de QR y el de PDF.

## Empezar

1. Abre el archivo **index.html** en Chrome o Edge actualizado. En una computadora puedes hacerlo con doble clic. En un teléfono es más práctico usar el enlace de GitHub Pages.
2. Pulsa **Probar con ejemplos** para leer dos imágenes ficticias. El total esperado es S/ 61.40. Pulsa **Vaciar lote** antes de comenzar con tus compras.
3. Elige varias fotos JPG, PNG o WebP, o uno o más PDF. También puedes arrastrarlos o usar **Tomar foto**. La cámara requiere permiso y depende del navegador. Si el teléfono guarda fotos en HEIC y el navegador no las lee, conviértelas a JPG.
4. Usa una boleta por foto o página. Toma la foto de frente, con buena luz y sin recortar la fecha, el encabezado, el total o el código QR. Evita reflejos, pliegues y fondos que ocupen demasiado espacio.
5. Abre cada fila y comprueba comercio, RUC, número, fecha, categoría, moneda, IGV y total. Puedes ampliar, girar y volver a leer la imagen. Al releer se reemplaza el contenido del formulario salvo la nota. Guarda para marcar la fila como revisada. Si un archivo no se pudo agregar, usa **Agregar manualmente**.
6. Selecciona **Descargar Excel**. Espera a que termine la descarga y abre el libro antes de vaciar el lote o salir.

La hoja **Boletas** contiene una fila por comprobante con filtros y montos numéricos. La hoja **Resumen** agrupa por categoría y separa PEN de USD. Los importes sin leer quedan en blanco. La cantidad incluye todas las filas, incluso las incompletas. Los posibles duplicados también se suman si no se eliminan. El resumen se construye con las categorías y monedas presentes al exportar. Si cambias categorías o agregas filas, vuelve a exportar desde la aplicación para reconstruir los grupos.

## Publicación en GitHub Pages

1. Entra en [GitHub](https://github.com/new) y crea un repositorio público, por ejemplo **boletascan**. Puedes inicializarlo con un README.
2. En **Add file → Upload files**, sube únicamente **index.html** a la raíz del repositorio. Confirma con **Commit changes**. El nombre debe quedar en minúsculas y sin sufijos.
3. En **Settings → Pages → Build and deployment**, selecciona **Deploy from a branch**. Elige **main**, carpeta **/ (root)** y pulsa **Save**.
4. Cuando GitHub termine la publicación, abre **Visit site**. La dirección habitual es https://TU-USUARIO.github.io/boletascan/ con tu usuario real.

El repositorio y el sitio son públicos. Mantén fuera tus comprobantes, hojas de cálculo y cualquier otro documento personal. Para actualizar la aplicación basta con reemplazar el HTML. Consulta la [guía oficial de GitHub Pages](https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Privacidad y límites

La aplicación conserva el lote temporalmente en la memoria de la pestaña. No utiliza cuentas, bases de datos, almacenamiento persistente del navegador, analítica ni servicios de reconocimiento remotos. El navegador descarga la aplicación al visitar GitHub Pages. GitHub puede registrar la visita, como explica en su [documentación](https://docs.github.com/es/pages/getting-started-with-github-pages/what-is-github-pages). La página impide conexiones externas de la aplicación mediante su política de contenido. Puedes usar la copia descargada en una computadora sin conexión.

Al recargar o cerrar la página pierdes el lote. Los documentos originales y el Excel descargado quedan donde los guardaste. El libro incluye nombres de archivos, notas y datos del comprobante. No incorpora imágenes ni el texto íntegro reconocido.

La lectura es aproximada. Está orientada a boletas peruanas, con soles por defecto, y admite USD. Si reconoce un QR compatible da prioridad a sus datos. No consulta SUNAT ni verifica la autenticidad del documento. La sugerencia de categoría depende del nombre comercial. Los duplicados se identifican por emisor y número. Los PDF con contraseña, formatos especiales y fotos borrosas pueden fallar. En equipos con poca memoria, usa lotes más pequeños. No divide varias boletas en una misma imagen ni desglosa productos.

## Para modificar el código

La carpeta src contiene los archivos editables. El archivo de la raíz está listo para publicar. Para generar otra versión desde el código fuente se necesitan Node.js 22.13 o posterior, npm y Python 3.10 o posterior. Desde esta carpeta ejecuta los siguientes comandos en orden.

    npm ci --ignore-scripts
    npm test
    python build.py

En sistemas que lo requieran usa python3. El resultado queda en dist/index.html. Reemplaza el archivo de la raíz por esa versión para publicarla. Las dependencias solo se instalan para reconstruir la aplicación. Sus licencias están incluidas en **Cómo funciona → Software y licencias**.
