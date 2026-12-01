import React, { useEffect, useRef } from 'react';
import {
  Animated,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

export default function BannerNotificacion({
  visible,
  titulo,
  mensaje,
  tipo = 'exito',
  textoAccion,
  onPressAccion,
  onOcultar,
}) {
  const animacion = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;

    Animated.spring(animacion, {
      toValue: 1,
      useNativeDriver: true,
      friction: 8,
      tension: 65,
    }).start();

    const temporizador = setTimeout(() => {
      Animated.timing(animacion, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start(() => {
        if (onOcultar) onOcultar();
      });
    }, 3200);

    return () => clearTimeout(temporizador);
  }, [visible, titulo, mensaje]);

  if (!visible) return null;

  const translateY = animacion.interpolate({
    inputRange: [0, 1],
    outputRange: [80, 0],
  });

  const esNeutral = tipo === 'neutral';

  return (
    <Animated.View
      style={[
        estilos.contenedorFlotante,
        {
          opacity: animacion,
          transform: [{ translateY }],
        },
      ]}
    >
      <View
        style={[
          estilos.tarjeta,
          esNeutral && estilos.tarjetaNeutral,
        ]}
      >
        <View
          style={[
            estilos.indicadorLateral,
            esNeutral && estilos.indicadorNeutral,
          ]}
        />
        <View style={estilos.textos}>
          <Text style={estilos.titulo} numberOfLines={1}>
            {titulo}
          </Text>
          {Boolean(mensaje) && (
            <Text style={estilos.mensaje} numberOfLines={2}>
              {mensaje}
            </Text>
          )}
        </View>

        {Boolean(textoAccion && onPressAccion) && (
          <TouchableOpacity
            style={estilos.botonAccion}
            onPress={onPressAccion}
          >
            <Text style={estilos.textoAccion}>{textoAccion}</Text>
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  contenedorFlotante: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    zIndex: 999,
  },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    elevation: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
  },
  tarjetaNeutral: {
    backgroundColor: '#2D3748',
  },
  indicadorLateral: {
    width: 4,
    height: '100%',
    minHeight: 32,
    borderRadius: 4,
    backgroundColor: '#2C8C99',
    marginRight: 12,
  },
  indicadorNeutral: {
    backgroundColor: '#8B1E1E',
  },
  textos: {
    flex: 1,
  },
  titulo: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  mensaje: {
    color: '#E2E8F0',
    fontSize: 12,
    marginTop: 2,
  },
  botonAccion: {
    marginLeft: 10,
    backgroundColor: '#2C8C99',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  textoAccion: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
});