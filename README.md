# Planificador de osteotomías de rodilla

> Herramienta de apoyo a la planificación, sin validación clínica. No sustituye el
> juicio del cirujano ni la medición con un software validado. Úsala bajo tu propia
> responsabilidad.

Herramienta de planificación de osteotomías alrededor de la rodilla sobre telerradiografía.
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

## Base de datos opcional

La página puede enviar cada caso a una hoja de cálculo propia a través de un receptor
de Google Apps Script. La URL del receptor se configura en la propia página y queda
guardada solo en ese navegador: no viaja en el código. Sin esa URL la página no envía
nada a ninguna parte.

La fila que se envía lleva un seudónimo del caso, las iniciales del observador, los
ángulos, la técnica y la planificación. Nunca nombre, RUT ni la imagen.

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
