const UMBRAL_LENTITUD_MS = 2000;

export const logger = {
  info(modulo, mensaje, detalle = '') {
    console.info(`[KIPUS][INFO][${modulo}] ${mensaje}`, detalle);
  },

  warn(modulo, mensaje, detalle = '') {
    console.warn(`[KIPUS][WARN][${modulo}] ${mensaje}`, detalle);
  },

  error(modulo, mensaje, error = '') {
    console.error(`[KIPUS][ERROR][${modulo}] ${mensaje}`, error);
  },

  async medirOperacion(modulo, nombreOperacion, fnAsincrona) {
    const inicio = Date.now();
    try {
      const resultado = await fnAsincrona();
      const duracion = Date.now() - inicio;
      if (duracion > UMBRAL_LENTITUD_MS) {
        this.warn(modulo, `${nombreOperacion} tardó ${duracion} ms (latencia alta)`);
      } else {
        this.info(modulo, `${nombreOperacion} completada en ${duracion} ms`);
      }
      return resultado;
    } catch (err) {
      const duracion = Date.now() - inicio;
      this.error(modulo, `${nombreOperacion} falló tras ${duracion} ms`, err?.message || err);
      throw err;
    }
  },
};