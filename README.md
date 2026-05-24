# Brújula de Comidas

App web local para registrar comidas, medir balance semanal, guardar antojitos y recibir sugerencias cuando no saben qué comer.

## Cómo usar

1. Abre `index.html` en el navegador.
2. Registra comidas desde la pestaña **Registrar**.
3. Usa **Decidir** cuando no sepan qué comer.
4. Revisa frecuencia y registros en **Historial**.
5. Guarda antojos en **Antojos**.
6. Exporta respaldo JSON desde **Datos**.

## Datos

La app usa `localStorage`, así que los datos viven en el navegador donde se use. Para pasar datos a otro celular o computador, exporta e importa el JSON.

## Para una futura versión con Firebase

Estructura sugerida:

- `users/{uid}`
- `meals/{mealId}`
- `cravings/{cravingId}`
- `settings/{coupleId}`

Campos principales de comida:

- `date`
- `slot`
- `title`
- `person`
- `source`
- `category`
- `tags`
- `reason`
- `feeling`
- `notes`
- `createdAt`
- `updatedAt`
