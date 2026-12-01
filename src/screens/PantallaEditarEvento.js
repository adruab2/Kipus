import React, { useState, useContext, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { WebView } from 'react-native-webview';
import { EventoContext } from '../context/EventoContext';
import BotonAccion from '../components/BotonAccion';
import { validarContenidoTaller } from '../utils/moderacion';
import { colors } from '../theme';

const IMAGEN_POR_DEFECTO =
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800';

const generarHtmlMapa = (latInicial, lngInicial) => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }
    .banner {
      position: fixed; bottom: 12px; left: 50%; transform: translateX(-50%);
      background: rgba(26,26,26,0.85); color: #fff; padding: 7px 14px;
      border-radius: 20px; font-family: sans-serif; font-size: 12px;
      z-index: 1000; white-space: nowrap;
    }
  </style>
</head>
<body>
  <div class="banner">Toca o arrastra el pin para ajustar el punto exacto</div>
  <div id="map"></div>
  <script>
    var lat = ${latInicial};
    var lng = ${lngInicial};
    var map = L.map('map').setView([lat, lng], 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);
    var marker = L.marker([lat, lng], { draggable: true }).addTo(map);

    function enviarCoords(nuevaLat, nuevaLng) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        lat: Number(nuevaLat.toFixed(6)),
        lng: Number(nuevaLng.toFixed(6))
      }));
    }

    window.moverMapa = function(nuevaLat, nuevaLng) {
      map.setView([nuevaLat, nuevaLng], 17);
      marker.setLatLng([nuevaLat, nuevaLng]);
    };

    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      enviarCoords(e.latlng.lat, e.latlng.lng);
    });

    marker.on('dragend', function(e) {
      var pos = marker.getLatLng();
      enviarCoords(pos.lat, pos.lng);
    });
  </script>
</body>
</html>
`;

export default function PantallaEditarEvento({ route, navigation }) {
  const { eventos, editarEvento } = useContext(EventoContext);
  const webViewRef = useRef(null);
  const scrollRef = useRef(null);

  const params = route.params || {};
  const idBuscado = params.evento?.id || params.eventoId || params.id;
  const evento =
    params.evento || eventos.find((e) => e.id === idBuscado) || {};

  const [titulo, setTitulo] = useState(evento.titulo || '');
  const [fecha, setFecha] = useState(evento.fecha || '');
  const [categoria, setCategoria] = useState(evento.categoria || '');
  const [imagen, setImagen] = useState(evento.imagen || IMAGEN_POR_DEFECTO);
  const [acercaDe, setAcercaDe] = useState(evento.acercaDe || '');
  const [consejo, setConsejo] = useState(evento.consejo || '');
  const [ubicacionNombre, setUbicacionNombre] = useState(evento.ubicacionNombre || '');
  const [latitud, setLatitud] = useState(evento.latitud ?? null);
  const [longitud, setLongitud] = useState(evento.longitud ?? null);
  const [obteniendoGps, setObteniendoGps] = useState(false);
  const [generandoLibro, setGenerandoLibro] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [modalMapaVisible, setModalMapaVisible] = useState(false);
  const [busquedaMapa, setBusquedaMapa] = useState('');
  const [buscandoEnMapa, setBuscandoEnMapa] = useState(false);
  const [coordsCentroMapa, setCoordsCentroMapa] = useState({
    lat: evento.latitud ?? -12.046374,
    lng: evento.longitud ?? -77.042793,
  });
  const [coordsTemporales, setCoordsTemporales] = useState({
    lat: evento.latitud ?? -12.046374,
    lng: evento.longitud ?? -77.042793,
  });

  const tomarFotoConCamara = async () => {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert(
        'Permiso requerido',
        'Debes permitir el acceso a la cámara para actualizar la foto del taller.'
      );
      return;
    }

    const resultado = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.35,
      base64: true,
    });

    if (!resultado.canceled && resultado.assets?.length > 0) {
      const asset = resultado.assets[0];
      if (asset.base64) {
        setImagen(`data:image/jpeg;base64,${asset.base64}`);
      } else if (asset.uri) {
        setImagen(asset.uri);
      }
    }
  };

  const seleccionarDeGaleria = async () => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert(
        'Permiso requerido',
        'Debes permitir el acceso a la galería para seleccionar una imagen.'
      );
      return;
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.35,
      base64: true,
    });

    if (!resultado.canceled && resultado.assets?.length > 0) {
      const asset = resultado.assets[0];
      if (asset.base64) {
        setImagen(`data:image/jpeg;base64,${asset.base64}`);
      } else if (asset.uri) {
        setImagen(asset.uri);
      }
    }
  };

  const obtenerUbicacionGPS = async () => {
    setObteniendoGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permiso denegado',
          'Activa el permiso de ubicación para registrar las coordenadas GPS del taller.'
        );
        return;
      }

      const posicion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const lat = Number(posicion.coords.latitude.toFixed(6));
      const lng = Number(posicion.coords.longitude.toFixed(6));
      setLatitud(lat);
      setLongitud(lng);

      if (!ubicacionNombre.trim()) {
        try {
          const direcciones = await Location.reverseGeocodeAsync({
            latitude: lat,
            longitude: lng,
          });
          if (direcciones?.length > 0) {
            const dir = direcciones[0];
            const partes = [dir.street, dir.district || dir.city, dir.region].filter(Boolean);
            if (partes.length > 0) {
              setUbicacionNombre(partes.join(', '));
            }
          }
        } catch {
          // Conservamos coordenadas aunque no resuelva dirección textual
        }
      }
    } catch {
      Alert.alert(
        'Error de GPS',
        'No se pudo obtener la ubicación actual. Verifica que el GPS esté encendido.'
      );
    } finally {
      setObteniendoGps(false);
    }
  };

  const abrirSelectorManualMapa = async () => {
    let inicial = {
      lat: latitud !== null ? latitud : -12.046374,
      lng: longitud !== null ? longitud : -77.042793,
    };

    if (latitud === null || longitud === null) {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          inicial = {
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          };
        }
      } catch {
        // Centro por defecto
      }
    }

    setBusquedaMapa('');
    setCoordsCentroMapa(inicial);
    setCoordsTemporales(inicial);
    setModalMapaVisible(true);
  };

  const buscarLugarEnMapa = async () => {
    const consulta = busquedaMapa.trim();
    if (!consulta) return;

    setBuscandoEnMapa(true);
    try {
      let lat = null;
      let lng = null;

      try {
        const resp = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(consulta)}`,
          {
            headers: {
              'User-Agent': 'KipusApp/1.0',
            },
          }
        );
        const data = await resp.json();
        if (Array.isArray(data) && data.length > 0) {
          lat = Number(parseFloat(data[0].lat).toFixed(6));
          lng = Number(parseFloat(data[0].lon).toFixed(6));
        }
      } catch {
        // Si falla Nominatim, probamos geocodificador nativo
      }

      if (lat === null || lng === null) {
        try {
          const resultadosNativos = await Location.geocodeAsync(consulta);
          if (resultadosNativos && resultadosNativos.length > 0) {
            lat = Number(resultadosNativos[0].latitude.toFixed(6));
            lng = Number(resultadosNativos[0].longitude.toFixed(6));
          }
        } catch {
          // Sin resultados nativos
        }
      }

      if (lat !== null && lng !== null) {
        setCoordsTemporales({ lat, lng });
        webViewRef.current?.injectJavaScript(`moverMapa(${lat}, ${lng}); true;`);
      } else {
        Alert.alert(
          'Sin resultados',
          `No se encontró "${consulta}". Prueba escribiendo una avenida, centro comercial o distrito cercano (ej: "Jockey Plaza, Lima").`
        );
      }
    } catch {
      Alert.alert('Error', 'No se pudo realizar la búsqueda en el mapa.');
    } finally {
      setBuscandoEnMapa(false);
    }
  };

  const confirmarPuntoManual = () => {
    setLatitud(coordsTemporales.lat);
    setLongitud(coordsTemporales.lng);
    setModalMapaVisible(false);
  };

  const generarRecomendacionLibro = async () => {
    const termino = categoria.trim() || titulo.trim();
    if (!termino) {
      Alert.alert(
        'Falta categoría',
        'Escribe primero una Categoría (ej: videojuegos, historia, arte) para consultar la API de libros.'
      );
      return;
    }

    setGenerandoLibro(true);
    try {
      const respuesta = await fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(termino)}&limit=5`
      );
      const datos = await respuesta.json();
      const resultados = datos.docs || [];

      if (resultados.length === 0) {
        Alert.alert(
          'Sin resultados',
          `No se encontraron libros para "${termino}". Prueba con otra categoría.`
        );
        return;
      }

      const elegido = resultados[Math.floor(Math.random() * resultados.length)];
      const tituloLibro = elegido.title || 'Título disponible en catálogo';
      const autorLibro = Array.isArray(elegido.author_name)
        ? elegido.author_name[0]
        : 'Autor desconocido';
      const anioLibro = elegido.first_publish_year ? ` (${elegido.first_publish_year})` : '';

      setConsejo(`Lectura recomendada: "${tituloLibro}" de ${autorLibro}${anioLibro}.`);
    } catch {
      Alert.alert(
        'Error de conexión',
        'No se pudo conectar con la API de Open Library en este momento.'
      );
    } finally {
      setGenerandoLibro(false);
    }
  };

  const manejarActualizar = async () => {
    if (!titulo.trim() || !fecha.trim() || !categoria.trim()) {
      Alert.alert(
        'Campos obligatorios',
        'Por favor completa el título, la fecha y la categoría del taller.'
      );
      return;
    }

    const revision = validarContenidoTaller({
      titulo,
      categoria,
      ubicacionNombre,
      acercaDe,
      consejo,
    });
    if (!revision.valido) {
      Alert.alert('Contenido no permitido', revision.mensaje);
      return;
    }

    if (!evento.id) {
      Alert.alert('Error', 'No se encontró el identificador del taller.');
      return;
    }

    setGuardando(true);
    try {
      await editarEvento(evento.id, {
        titulo: titulo.trim(),
        fecha: fecha.trim(),
        categoria: categoria.trim(),
        imagen: imagen.trim() || IMAGEN_POR_DEFECTO,
        acercaDe: acercaDe.trim(),
        consejo: consejo.trim(),
        ubicacionNombre: ubicacionNombre.trim(),
        latitud,
        longitud,
        secciones: evento.secciones || [],
      });

      Alert.alert('Cambios guardados', 'El taller se actualizó correctamente.');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error al actualizar', error?.message || 'No se pudieron guardar los cambios.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={estilos.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}
    >
      <ScrollView
        ref={scrollRef}
        style={estilos.contenedor}
        contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={estilos.etiqueta}>Fotografía del Taller</Text>
        <Image source={{ uri: imagen }} style={estilos.vistaPrevia} />

        <View style={estilos.filaBotonesImagen}>
          <TouchableOpacity
            style={estilos.botonCamara}
            onPress={tomarFotoConCamara}
            disabled={guardando}
          >
            <Text style={estilos.textoBotonCamara}>Tomar Nueva Foto</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={estilos.botonGaleria}
            onPress={seleccionarDeGaleria}
            disabled={guardando}
          >
            <Text style={estilos.textoBotonGaleria}>Galería</Text>
          </TouchableOpacity>
        </View>

        <Text style={estilos.etiqueta}>Título del Taller *</Text>
        <TextInput
          style={estilos.input}
          value={titulo}
          onChangeText={setTitulo}
          placeholder="Título del taller"
          placeholderTextColor={colors.placeholder}
          editable={!guardando}
        />

        <Text style={estilos.etiqueta}>Fecha y Horario *</Text>
        <TextInput
          style={estilos.input}
          value={fecha}
          onChangeText={setFecha}
          placeholder="Fecha y hora"
          placeholderTextColor={colors.placeholder}
          editable={!guardando}
        />

        <Text style={estilos.etiqueta}>Categoría *</Text>
        <TextInput
          style={estilos.input}
          value={categoria}
          onChangeText={setCategoria}
          placeholder="Ej: videojuegos, historia, arte"
          placeholderTextColor={colors.placeholder}
          editable={!guardando}
        />

        <Text style={estilos.etiqueta}>Nombre del Lugar / Sede (Editable)</Text>
        <TextInput
          style={estilos.input}
          value={ubicacionNombre}
          onChangeText={setUbicacionNombre}
          placeholder="Escribe el nombre que verán los asistentes (ej: Mi casa, Jockey Plaza...)"
          placeholderTextColor={colors.placeholder}
          editable={!guardando}
        />

        <View style={estilos.filaBotonesGps}>
          <TouchableOpacity
            style={[estilos.botonSecundario, estilos.botonMitad]}
            onPress={obtenerUbicacionGPS}
            disabled={guardando || obteniendoGps}
          >
            {obteniendoGps ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text style={estilos.textoBotonSecundario}>
                Elegir ubicación actual
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[estilos.botonBuscarLugar, estilos.botonMitad]}
            onPress={abrirSelectorManualMapa}
            disabled={guardando || obteniendoGps}
          >
            <Text style={estilos.textoBotonBuscarLugar}>
              Elegir ubicación manualmente
            </Text>
          </TouchableOpacity>
        </View>

        {latitud !== null && longitud !== null && (
          <View style={estilos.cajaCoordenadas}>
            <Text style={estilos.textoCoordenadas}>
              Coordenadas GPS: {latitud}, {longitud}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setLatitud(null);
                setLongitud(null);
              }}
              disabled={guardando}
            >
              <Text style={estilos.textoLimpiarGps}>Quitar</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={estilos.etiqueta}>Acerca del Taller</Text>
        <TextInput
          style={[estilos.input, estilos.areaTexto]}
          value={acercaDe}
          onChangeText={setAcercaDe}
          placeholder="Descripción del taller"
          placeholderTextColor={colors.placeholder}
          onFocus={() => {
            setTimeout(() => {
              scrollRef.current?.scrollToEnd({ animated: true });
            }, 150);
          }}
          multiline
          numberOfLines={4}
          editable={!guardando}
        />

        <View style={estilos.filaEtiquetaApi}>
          <Text style={estilos.etiqueta}>Recomendación de Libro (API Open Library)</Text>
        </View>
        <TextInput
          style={[estilos.input, estilos.areaTextoCorta]}
          value={consejo}
          onChangeText={setConsejo}
          placeholder="Puedes escribirla manualmente o pulsar Generar recomendación..."
          placeholderTextColor={colors.placeholder}
          onFocus={() => {
            setTimeout(() => {
              scrollRef.current?.scrollToEnd({ animated: true });
            }, 150);
          }}
          multiline
          numberOfLines={3}
          editable={!guardando}
        />

        <TouchableOpacity
          style={estilos.botonApi}
          onPress={generarRecomendacionLibro}
          disabled={guardando || generandoLibro}
        >
          {generandoLibro ? (
            <ActivityIndicator size="small" color={colors.institutional} />
          ) : (
            <Text style={estilos.textoBotonApi}>Generar recomendación</Text>
          )}
        </TouchableOpacity>

        <View style={estilos.seccionGuardar}>
          {guardando ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : (
            <BotonAccion
              titulo="Guardar Cambios"
              variante="primary"
              onPress={manejarActualizar}
            />
          )}
        </View>

        <Modal
          visible={modalMapaVisible}
          animationType="slide"
          onRequestClose={() => setModalMapaVisible(false)}
        >
          <View style={estilos.contenedorModal}>
            <View style={estilos.cabeceraModal}>
              <Text style={estilos.tituloModal}>Seleccionar Punto en el Mapa</Text>
              <Text style={estilos.subtituloModal}>
                Coordenadas: {coordsTemporales.lat}, {coordsTemporales.lng}
              </Text>

              <View style={estilos.barraBusquedaMapa}>
                <TextInput
                  style={estilos.inputBusquedaMapa}
                  placeholder="Buscar lugar o dirección (ej: Jockey Plaza, Lima)"
                  placeholderTextColor={colors.placeholder}
                  value={busquedaMapa}
                  onChangeText={setBusquedaMapa}
                  returnKeyType="search"
                  onSubmitEditing={buscarLugarEnMapa}
                />
                <TouchableOpacity
                  style={estilos.botonIrMapa}
                  onPress={buscarLugarEnMapa}
                  disabled={buscandoEnMapa}
                >
                  {buscandoEnMapa ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Text style={estilos.textoBotonIrMapa}>Buscar</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            <WebView
              ref={webViewRef}
              style={estilos.mapaWebview}
              originWhitelist={['*']}
              source={{
                html: generarHtmlMapa(coordsCentroMapa.lat, coordsCentroMapa.lng),
              }}
              onMessage={(event) => {
                try {
                  const dato = JSON.parse(event.nativeEvent.data);
                  if (dato.lat && dato.lng) {
                    setCoordsTemporales({ lat: dato.lat, lng: dato.lng });
                  }
                } catch {
                  // Ignorar mensajes no JSON
                }
              }}
            />

            <View style={estilos.pieModal}>
              <TouchableOpacity
                style={estilos.botonCancelarModal}
                onPress={() => setModalMapaVisible(false)}
              >
                <Text style={estilos.textoCancelarModal}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={estilos.botonConfirmarModal}
                onPress={confirmarPuntoManual}
              >
                <Text style={estilos.textoConfirmarModal}>Confirmar este punto</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contenido: {
    padding: 16,
    paddingBottom: 140,
  },
  etiqueta: {
    fontSize: 13,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 6,
  },
  filaEtiquetaApi: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vistaPrevia: {
    width: '100%',
    height: 180,
    borderRadius: 10,
    backgroundColor: colors.borderLight,
    marginBottom: 10,
  },
  filaBotonesImagen: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  botonCamara: {
    flex: 2,
    backgroundColor: colors.institutional,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  textoBotonCamara: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 13,
  },
  botonGaleria: {
    flex: 1,
    backgroundColor: colors.surface,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  textoBotonGaleria: {
    color: colors.text,
    fontWeight: 'bold',
    fontSize: 13,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
    fontSize: 15,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  filaBotonesGps: {
    flexDirection: 'row',
    gap: 8,
    marginTop: -6,
    marginBottom: 12,
  },
  botonMitad: {
    flex: 1,
    justifyContent: 'center',
  },
  botonSecundario: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  textoBotonSecundario: {
    color: colors.primary,
    fontWeight: 'bold',
    fontSize: 12,
    textAlign: 'center',
  },
  botonBuscarLugar: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.institutional,
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  textoBotonBuscarLugar: {
    color: colors.institutional,
    fontWeight: 'bold',
    fontSize: 12,
    textAlign: 'center',
  },
  cajaCoordenadas: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  textoCoordenadas: {
    fontSize: 12,
    fontWeight: 'bold',
    color: colors.primary,
  },
  textoLimpiarGps: {
    fontSize: 12,
    fontWeight: 'bold',
    color: colors.danger,
  },
  botonApi: {
    backgroundColor: colors.institutionalSoft,
    borderWidth: 1,
    borderColor: colors.institutional,
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginTop: -6,
    marginBottom: 18,
  },
  textoBotonApi: {
    color: colors.institutional,
    fontWeight: 'bold',
    fontSize: 13,
  },
  areaTexto: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  areaTextoCorta: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  seccionGuardar: {
    marginTop: 4,
  },
  contenedorModal: {
    flex: 1,
    backgroundColor: colors.background,
  },
  cabeceraModal: {
    backgroundColor: colors.institutional,
    paddingTop: 42,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  tituloModal: {
    color: colors.white,
    fontSize: 17,
    fontWeight: 'bold',
  },
  subtituloModal: {
    color: colors.white,
    fontSize: 12,
    opacity: 0.9,
    marginTop: 2,
    marginBottom: 10,
  },
  barraBusquedaMapa: {
    flexDirection: 'row',
    gap: 8,
  },
  inputBusquedaMapa: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.text,
  },
  botonIrMapa: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoBotonIrMapa: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 13,
  },
  mapaWebview: {
    flex: 1,
  },
  pieModal: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  botonCancelarModal: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  textoCancelarModal: {
    color: colors.text,
    fontWeight: 'bold',
    fontSize: 14,
  },
  botonConfirmarModal: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  textoConfirmarModal: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
});