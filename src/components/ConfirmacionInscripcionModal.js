import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

export default function ConfirmacionInscripcionModal({
  visible,
  evento,
  estaInscrito,
  cargando,
  onCancelar,
  onConfirmar,
}) {
  if (!evento) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancelar}
    >
      <View style={estilos.fondo}>
        <View style={estilos.tarjeta}>
          <View
            style={[
              estilos.franjaSuperior,
              estaInscrito && estilos.franjaCancelar,
            ]}
          />

          <View style={estilos.contenido}>
            <Text style={estilos.etiquetaCategoria}>
              {evento.categoria || 'TALLER'}
            </Text>

            <Text style={estilos.titulo}>
              {estaInscrito ? 'Cancelar inscripción' : 'Confirmar inscripción'}
            </Text>

            <Text style={estilos.mensaje}>
              {estaInscrito
                ? `¿Estás seguro que deseas cancelar tu inscripción a "${evento.titulo}"?`
                : `¿Estás seguro que deseas inscribirte a "${evento.titulo}"?`}
            </Text>

            {Boolean(evento.fecha) && (
              <View style={estilos.cajaFecha}>
                <Text style={estilos.textoFecha}>{evento.fecha}</Text>
              </View>
            )}

            <View style={estilos.filaBotones}>
              <TouchableOpacity
                style={estilos.botonSecundario}
                onPress={onCancelar}
                disabled={cargando}
              >
                <Text style={estilos.textoSecundario}>No, volver</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  estilos.botonPrimario,
                  estaInscrito && estilos.botonPeligro,
                ]}
                onPress={onConfirmar}
                disabled={cargando}
              >
                {cargando ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={estilos.textoPrimario}>
                    {estaInscrito ? 'Sí, cancelar' : 'Sí, inscribirme'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: 'rgba(26, 26, 26, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  tarjeta: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  franjaSuperior: {
    height: 6,
    backgroundColor: '#2C8C99',
  },
  franjaCancelar: {
    backgroundColor: '#8B1E1E',
  },
  contenido: {
    padding: 22,
  },
  etiquetaCategoria: {
    alignSelf: 'flex-start',
    backgroundColor: '#F5EFEB',
    color: '#8B1E1E',
    fontSize: 11,
    fontWeight: 'bold',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  titulo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  mensaje: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
    marginBottom: 14,
  },
  cajaFecha: {
    backgroundColor: '#F5EFEB',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 18,
  },
  textoFecha: {
    fontSize: 13,
    fontWeight: '600',
    color: '#5F6B7A',
  },
  filaBotones: {
    flexDirection: 'row',
    gap: 10,
  },
  botonSecundario: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoSecundario: {
    color: '#475569',
    fontWeight: 'bold',
    fontSize: 14,
  },
  botonPrimario: {
    flex: 1.3,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#2C8C99',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonPeligro: {
    backgroundColor: '#8B1E1E',
  },
  textoPrimario: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
});