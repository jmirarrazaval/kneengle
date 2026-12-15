# Kneengle

> Herramienta de apoyo a la planificación, sin validación clínica. No sustituye el
> juicio del cirujano ni la medición con un software validado. Úsala bajo tu propia
> responsabilidad.

Planificación de osteotomías alrededor de la rodilla sobre telerradiografía.
Se marcan puntos sobre la imagen y el programa calcula los ángulos, propone la técnica y
planifica la cuña según el método de Miniaci.

## Cómo funciona

Todo corre en el navegador. La radiografía nunca sale del computador: no se sube a ningún
servidor, no hay cuentas y no hay registro.

Tres modos:

1. Solo mediciones: los 11 puntos y los ángulos.
2. Mediciones y qué osteotomía: añade el algoritmo de decisión y la propuesta de técnica.
3. Todo: añade bisagra, cuña, simulación de la corrección e informe para imprimir.

Se puede subir de modo a mitad de caso sin volver a marcar nada.

## Formatos de imagen

DICOM (sin comprimir, RLE, JPEG lossless y JPEG baseline), archivos ZIP de estudio
exportados desde el visor, y PNG o JPG.

## Las dos páginas del estudio

Para el estudio de validación hay dos páginas aparte, una por brazo, independientes de
Kneengle y congeladas: así los cambios que se le hagan a Kneengle no alteran el
instrumento que se está midiendo.

Las dos comparan los mismos cuatro ángulos, HKA, mLDFA, mMPTA y JLCA, guardan además el
MAD y el JLO, piden código del caso, sesión, seudónimo del evaluador y lado, cuentan el
tiempo por caso y escriben en hojas distintas de la misma planilla, con columnas
idénticas para poder apilarlas.

### `medir.html`, brazo asistido

Se marcan los once puntos de siempre y el programa calcula los ángulos. Nada más: sin
modos, sin algoritmo de decisión, sin bisagra, sin cuña, sin informe y sin cargar casos
guardados. El centro de la rodilla es siempre la base de las espinas y no se usan los
puntos corticales opcionales, para que todos los evaluadores hagan exactamente lo mismo.

Verificado contra Kneengle sobre los mismos once puntos: diferencia cero en los cuatro
ángulos, en el MAD, en el JLO y hasta en el radio de la circunferencia de la cabeza
femoral.

### `visor.html`, brazo manual

Un visor de telerradiografía parecido al de la clínica: desplazar, acercar, ventana y nivel,
invertir, lupa, regla, ángulo de tres puntos, ángulo entre dos rectas, círculo de tres
puntos y calibración. No sugiere puntos ni corrige las líneas: cada ángulo sale de
donde hizo clic quien mide.

Los ángulos se marcan como en el visor del PACS: cuatro puntos, dos por cada recta, y
el programa da el ángulo que forman. El eje mecánico también, porque el centro de la
rodilla del fémur, en la escotadura, y el de la tibia, entre las espinas, son puntos
distintos y conviene marcarlos por separado. Son cuatro mediciones, dieciséis clics.

Así los evaluadores no necesitan instalar nada ni entrar al PACS. Las fórmulas y las
convenciones de signo son las mismas de Kneengle, verificadas con diferencia cero.

Ninguna de las tres páginas está enlazada con las otras, a propósito: durante el estudio
cada evaluador recibe solo la dirección de la que le toca esa sesión.

## Base de datos opcional

La página puede enviar cada caso a una hoja de cálculo propia a través de un receptor
de Google Apps Script. La URL del receptor se configura en la propia página y queda
guardada solo en ese navegador: no viaja en el código. Sin esa URL la página no envía
nada a ninguna parte.

La fila que se envía lleva un seudónimo del caso, las iniciales del observador, los
ángulos, la técnica y la planificación. Nunca nombre, RUT ni la imagen.

El receptor escribe en tres hojas de la misma planilla: `casos` para lo que viene de
Kneengle, `tradicional` para el brazo manual y `asistido` para el de once puntos. La página indica cuál con el
campo `hoja`. El orden de las columnas de `casos` no se toca nunca, porque las filas ya
guardadas se desalinearían; si la cabecera de una hoja no calza con la que espera el
script, el receptor se niega a escribir y lo avisa en vez de corromper los datos.

Cada fila se identifica por `id`. En las dos páginas del estudio el `id` se arma con el
código del caso, el seudónimo del evaluador y el número de sesión, así que volver a guardar corrige la
fila en lugar de duplicarla, y cada sesión ocupa una fila propia.

## Puesta en marcha del receptor

1. Crear una hoja de cálculo de Google.
2. Crear un proyecto de Apps Script con el código de `apps-script.gs`, reemplazando
   `SS_ID` por el identificador de esa hoja.
3. Implementar como aplicación web, ejecutando como uno mismo y con acceso para
   cualquier usuario.
4. Pegar la URL resultante en la página, en Configurar planilla.

## Licencia y citación

MIT. Si la usas en un trabajo, el archivo `CITATION.cff` tiene el formato de cita.

## Advertencia

Es una herramienta de apoyo a la planificación. No sustituye el juicio clínico ni
reemplaza la medición por un software validado. No está validada clínicamente: el
acuerdo con software de referencia y la repetibilidad entre observadores están en
curso y no hay resultados publicados.
