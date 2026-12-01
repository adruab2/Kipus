import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import BotonAccion from './BotonAccion';

export default function TarjetaEvento({
  evento,
  rol,
  esPropio,
  onPressDetalle,
  onPressInscribir,
  onPressEditar,
  onPressEliminar,
  onPressRestaurar,
}) {
  const esAdmin = rol === 'admin';
  const requiereRevision = evento.oculto || (evento.reportes ?? 0) > 0;

  return (
    <View style={[estilos.tarjeta, evento.oculto && estilos.tarjetaOculta]}>
      <Image
        source={{
          uri:
            evento.imagen ||
            'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800',
        }}
        style={estilos.imagen}
      />

      <View style={estilos.cuerpo}>
        <View style={estilos.filaEtiquetas}>
          <View style={estilos.filaBadges}>
            <Text style={estilos.tagCategoria}>
              {evento.categoria || 'General'}
            </Text>
            {esPropio && !esAdmin && (
              <Text style={estilos.tagPropio}>Tu publicación</Text>
            )}
            {evento.oculto && (
              <Text style={estilos.tagOculto}>
                Oculto ({evento.reportes ?? 0} rep.)
              </Text>
            )}
            {!evento.oculto && esAdmin && (evento.reportes ?? 0) > 0 && (
              <Text style={estilos.tagAlerta}>
                {evento.reportes} reporte(s)
              </Text>
            )}
          </View>
          <Text style={estilos.tagFecha}>{evento.fecha}</Text>
        </View>

        <Text style={estilos.titulo}>{evento.titulo}</Text>

        {evento.acercaDe ? (
          <Text style={estilos.descripcion} numberOfLines={2}>
            {evento.acercaDe}
          </Text>
        ) : null}

        {esAdmin ? (
          <>
            <View style={estilos.filaBotones}>
              <BotonAccion
                titulo="Ver detalles"
                variante="primary"
                onPress={onPressDetalle}
                estiloPersonalizado={estilos.botonFlex}
              />
              <BotonAccion
                titulo="Editar"
                variante="secondary"
                onPress={onPressEditar}
                estiloPersonalizado={estilos.botonFlex}
              />
              <BotonAccion
                titulo="Eliminar"
                variante="danger"
                onPress={onPressEliminar}
                estiloPersonalizado={estilos.botonFlex}
              />
            </View>
            {requiereRevision && onPressRestaurar && (
              <View style={estilos.filaRestaurar}>
                <BotonAccion
                  titulo={
                    evento.oculto
                      ? 'Todo en orden (Restaurar al Tablero)'
                      : 'Todo en orden (Limpiar Reportes)'
                  }
                  variante="success"
                  onPress={onPressRestaurar}
                />
              </View>
            )}
          </>
        ) : esPropio ? (
          <View style={estilos.filaBotones}>
            <BotonAccion
              titulo="Ver"
              variante="primary"
              onPress={onPressDetalle}
              estiloPersonalizado={estilos.botonFlex}
            />
            <BotonAccion
              titulo="Editar"
              variante="secondary"
              onPress={onPressEditar}
              estiloPersonalizado={estilos.botonFlex}
            />
            <BotonAccion
              titulo="Eliminar"
              variante="danger"
              onPress={onPressEliminar}
              estiloPersonalizado={estilos.botonFlex}
            />
          </View>
        ) : (
          <View style={estilos.filaBotones}>
            <BotonAccion
              titulo={evento.inscrito ? 'Inscrito' : 'Inscribirse'}
              variante={evento.inscrito ? 'success' : 'primary'}
              onPress={onPressInscribir}
              estiloPersonalizado={estilos.botonFlex}
            />
            <BotonAccion
              titulo="Ver detalles"
              variante="secondary"
              onPress={onPressDetalle}
              estiloPersonalizado={estilos.botonFlex}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  tarjetaOculta: {
    borderColor: '#C53030',
    borderWidth: 1.5,
  },
  imagen: {
    width: '100%',
    height: 150,
    resizeMode: 'cover',
  },
  cuerpo: {
    padding: 16,
  },
  filaEtiquetas: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  filaBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagCategoria: {
    backgroundColor: '#E6F4FE',
    color: '#006699',
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    textTransform: 'uppercase',
  },
  tagPropio: {
    backgroundColor: '#E6FFFA',
    color: '#234E52',
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  tagOculto: {
    backgroundColor: '#FED7D7',
    color: '#9B2C2C',
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  tagAlerta: {
    backgroundColor: '#FEFCBF',
    color: '#975A16',
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  tagFecha: {
    fontSize: 12,
    color: '#5F6B7A',
    fontWeight: '600',
  },
  titulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  descripcion: {
    fontSize: 14,
    color: '#555555',
    lineHeight: 20,
    marginBottom: 14,
  },
  filaBotones: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  filaRestaurar: {
    marginTop: 8,
  },
  botonFlex: {
    flex: 1,
  },
});