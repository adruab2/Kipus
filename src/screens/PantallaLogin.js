import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { EventoContext } from '../context/EventoContext';
import { colors } from '../theme';

export default function PantallaLogin({ navigation }) {
  const { iniciarSesion } = useContext(EventoContext);
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);

  const manejarLogin = async () => {
    if (!correo.trim() || !password.trim()) {
      Alert.alert('Campos incompletos', 'Por favor ingresa tu correo y contraseña.');
      return;
    }

    setCargando(true);
    try {
      const resultado = await iniciarSesion(correo, password);
      if (!resultado.exito) {
        Alert.alert('Acceso denegado', resultado.mensaje);
      }
    } finally {
      setCargando(false);
    }
  };

  const autocompletarPrueba = (tipo) => {
    if (tipo === 'admin') {
      setCorreo('admin@kipus.com');
      setPassword('123456');
    } else {
      setCorreo('usuario@kipus.com');
      setPassword('123456');
    }
  };

  return (
    <KeyboardAvoidingView
      style={estilos.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={estilos.cajaLogin}>
        <Text style={estilos.logo}>KIPUS</Text>
        <Text style={estilos.subtitulo}>Gestión de Talleres y Eventos</Text>

        <Text style={estilos.etiqueta}>Correo Electrónico</Text>
        <TextInput
          style={estilos.input}
          placeholder="ejemplo@kipus.com"
          placeholderTextColor={colors.placeholder}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!cargando}
          value={correo}
          onChangeText={setCorreo}
        />

        <Text style={estilos.etiqueta}>Contraseña</Text>
        <TextInput
          style={estilos.input}
          placeholder="••••••••"
          placeholderTextColor={colors.placeholder}
          secureTextEntry
          editable={!cargando}
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          style={[estilos.botonPrincipal, cargando && estilos.botonDeshabilitado]}
          onPress={manejarLogin}
          disabled={cargando}
          activeOpacity={0.85}
        >
          {cargando ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={estilos.textoBotonPrincipal}>Iniciar Sesión</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={estilos.enlaceRegistro}
          onPress={() => navigation.navigate('Registro')}
          disabled={cargando}
        >
          <Text style={estilos.textoEnlace}>
            ¿No tienes cuenta?{' '}
            <Text style={{ fontWeight: 'bold', color: colors.institutional }}>Regístrate aquí</Text>
          </Text>
        </TouchableOpacity>

        {/* Botones de autocompletado rápido para pruebas */}
        <View style={estilos.cajaPruebas}>
          <Text style={estilos.tituloPruebas}>Credenciales de prueba (contraseña: 123456):</Text>
          <View style={estilos.filaPruebas}>
            <TouchableOpacity
              style={estilos.botonPrueba}
              onPress={() => autocompletarPrueba('admin')}
              disabled={cargando}
            >
              <Text style={estilos.textoPrueba}>Admin</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={estilos.botonPrueba}
              onPress={() => autocompletarPrueba('usuario')}
              disabled={cargando}
            >
              <Text style={estilos.textoPrueba}>Usuario</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: 20,
  },
  cajaLogin: {
    backgroundColor: colors.surface,
    padding: 25,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  logo: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.institutional,
    textAlign: 'center',
    letterSpacing: 3,
  },
  subtitulo: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 25,
    fontWeight: '600',
  },
  etiqueta: {
    fontSize: 13,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 15,
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
  },
  botonPrincipal: {
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5,
  },
  botonDeshabilitado: {
    opacity: 0.7,
  },
  textoBotonPrincipal: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  enlaceRegistro: {
    marginTop: 18,
    alignItems: 'center',
  },
  textoEnlace: {
    fontSize: 14,
    color: colors.muted,
  },
  cajaPruebas: {
    marginTop: 25,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    alignItems: 'center',
  },
  tituloPruebas: {
    fontSize: 11,
    color: '#888888',
    marginBottom: 8,
  },
  filaPruebas: {
    flexDirection: 'row',
    gap: 10,
  },
  botonPrueba: {
    backgroundColor: '#F4F6F8',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  textoPrueba: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '600',
  },
});