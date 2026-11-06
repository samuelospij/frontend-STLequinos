import React, { useState } from 'react';

// Si deseas probar con un token manual de Swagger sin login, pégalo aquí adentro
const TOKEN_SWAGGER = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJzYW11QGdtYWlsLmNvbSIsInJvbCI6IlNVUEVSQURNSU4iLCJpYXQiOjE3OTM5MDY4NzUsImV4cCI6MTc5Mzk0Mjg3NX0.Qp4Arrpt-La35XZJk-SOunBzmFnHMeqdr1C9gvp6R7Q";

export const BitacoraScanner = () => {
  const [imagen, setImagen] = useState(null);
  const [preview, setPreview] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [formData, setFormData] = useState({
    tipoRegistro: '',
    nombreAnimal: '',
    identificacionAnimal: '',
    fecha: '',
    diagnosticoOConcepto: '',
    tratamientoOAccion: '',
    productoUtilizado: '',
    cantidadConsumida: '',
    unidadMedida: '',
    responsable: '',
    observaciones: ''
  });

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImagen(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleAnalizar = async () => {
    if (!imagen) {
      alert('Por favor selecciona una foto de la bitácora primero.');
      return;
    }

    setCargando(true);
    const dataToSend = new FormData();
    dataToSend.append('foto', imagen);

    const token = localStorage.getItem('token') || TOKEN_SWAGGER;

    try {
      const response = await fetch('http://localhost:8080/api/ia/procesar-bitacora', {
        method: 'POST',
        body: dataToSend,
      });

      if (!response.ok) {
        throw new Error(`Error en el servidor: ${response.status}`);
      }

      const data = await response.json();

      setFormData({
        tipoRegistro: data.tipoRegistro || '',
        nombreAnimal: data.nombreAnimal || '',
        identificacionAnimal: data.identificacionAnimal || '',
        fecha: data.fecha || '',
        diagnosticoOConcepto: data.diagnosticoOConcepto || '',
        tratamientoOAccion: data.tratamientoOAccion || '',
        productoUtilizado: data.productoUtilizado || '',
        cantidadConsumida: data.cantidadConsumida || 0,
        unidadMedida: data.unidadMedida || '',
        responsable: data.responsable || '',
        observaciones: data.observaciones || ''
      });

    } catch (error) {
      console.error('Error al analizar la imagen:', error);
      alert('Ocurrió un error al procesar la foto. Revisa la consola para más detalles.');
    } finally {
      setCargando(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmitFinal = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem('token');

    try {
      // Reemplaza esta URL por la ruta exacta de tu controlador en Swagger que guarda los registros
      const response = await fetch('http://localhost:8080/api/historial-clinico', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // <--- Añade esta línea con el token
          // Descomenta la siguiente línea si el endpoint de guardado exige el Token JWT:
          // 'Authorization': `Bearer ${localStorage.getItem('token') || 'TU_TOKEN_AQUI'}`
        },
        body: JSON.stringify(formData), // Convierte los datos del formulario a JSON
      });

      if (!response.ok) {
        throw new Error(`Error al guardar: ${response.status}`);
      }

      alert(`¡Registro guardado exitosamente en la base de datos para ${formData.nombreAnimal}!`);
      
      // Opcional: Limpiar el formulario después de guardar
      setFormData({
        tipoRegistro: '', nombreAnimal: '', identificacionAnimal: '', fecha: '',
        diagnosticoOConcepto: '', tratamientoOAccion: '', productoUtilizado: '',
        cantidadConsumida: '', unidadMedida: '', responsable: '', observaciones: ''
      });
      setImagen(null);
      setPreview(null);

    } catch (error) {
      console.error('Error al guardar en BD:', error);
      alert('Hubo un error al intentar guardar el registro en la base de datos.');
    }
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1>STL Equinos — Módulo de Inteligencia Artificial</h1>
        <p>Digitalización automática de bitácoras de campo manuscritas</p>
      </header>

      <div style={styles.grid}>
        {/* PANEL IZQUIERDO: Carga de Imagen */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>1. Captura / Carga de Bitácora</h2>
          
          <input 
            type="file" 
            accept="image/*" 
            onChange={handleImageChange} 
            style={styles.fileInput}
          />

          {preview ? (
            <div style={styles.imageContainer}>
              <img src={preview} alt="Vista previa" style={styles.image} />
            </div>
          ) : (
            <div style={styles.placeholder}>
              <p>Selecciona una imagen manuscrita de prueba</p>
            </div>
          )}

          <button 
            type="button"
            onClick={handleAnalizar} 
            disabled={cargando || !imagen}
            style={{
              ...styles.btnPrimary,
              backgroundColor: cargando ? '#718096' : '#2B6CB0',
              cursor: cargando || !imagen ? 'not-allowed' : 'pointer'
            }}
          >
            {cargando ? 'Analizando con Gemini AI...' : 'Procesar Bitácora con IA'}
          </button>
        </div>

        {/* PANEL DERECHO: Formulario autocompletado */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>2. Verificación y Confirmación de Datos</h2>
          
          <form onSubmit={handleSubmitFinal} style={styles.form}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Tipo de Registro:</label>
              <input 
                type="text" 
                name="tipoRegistro" 
                value={formData.tipoRegistro} 
                onChange={handleChange} 
                style={styles.input} 
              />
            </div>

            <div style={styles.row}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Nombre del Animal:</label>
                <input 
                  type="text" 
                  name="nombreAnimal" 
                  value={formData.nombreAnimal} 
                  onChange={handleChange} 
                  style={styles.input} 
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>ID / Microchip:</label>
                <input 
                  type="text" 
                  name="identificacionAnimal" 
                  value={formData.identificacionAnimal} 
                  onChange={handleChange} 
                  style={styles.input} 
                />
              </div>
            </div>

            <div style={styles.row}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Fecha (YYYY-MM-DD):</label>
                <input 
                  type="text" 
                  name="fecha" 
                  value={formData.fecha} 
                  onChange={handleChange} 
                  style={styles.input} 
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Responsable:</label>
                <input 
                  type="text" 
                  name="responsable" 
                  value={formData.responsable} 
                  onChange={handleChange} 
                  style={styles.input} 
                />
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Producto / Insumo Utilizado:</label>
              <input 
                type="text" 
                name="productoUtilizado" 
                value={formData.productoUtilizado} 
                onChange={handleChange} 
                style={styles.input} 
              />
            </div>

            <div style={styles.row}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Cantidad Consumida:</label>
                <input 
                  type="number" 
                  step="0.01" 
                  name="cantidadConsumida" 
                  value={formData.cantidadConsumida} 
                  onChange={handleChange} 
                  style={styles.input} 
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Unidad de Medida:</label>
                <input 
                  type="text" 
                  name="unidadMedida" 
                  value={formData.unidadMedida} 
                  onChange={handleChange} 
                  style={styles.input} 
                />
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Diagnóstico / Concepto:</label>
              <input 
                type="text" 
                name="diagnosticoOConcepto" 
                value={formData.diagnosticoOConcepto} 
                onChange={handleChange} 
                style={styles.input} 
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Tratamiento / Acción:</label>
              <input 
                type="text" 
                name="tratamientoOAccion" 
                value={formData.tratamientoOAccion} 
                onChange={handleChange} 
                style={styles.input} 
              />
            </div>

            <button type="submit" style={styles.btnSuccess}>
              Aprobar y Registrar en Base de Datos
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '24px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    color: '#2D3748'
  },
  header: {
    marginBottom: '24px',
    borderBottom: '2px solid #E2E8F0',
    paddingBottom: '12px'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '24px'
  },
  card: {
    backgroundColor: '#FFFFFF',
    border: '1px solid #E2E8F0',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
  },
  cardTitle: {
    fontSize: '1.25rem',
    marginBottom: '16px',
    color: '#1A202C'
  },
  fileInput: {
    marginBottom: '16px',
    width: '100%'
  },
  imageContainer: {
    width: '100%',
    height: '320px',
    borderRadius: '8px',
    overflow: 'hidden',
    backgroundColor: '#EDF2F7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  image: {
    maxWidth: '100%',
    maxHeight: '100%',
    objectFit: 'contain'
  },
  placeholder: {
    height: '240px',
    border: '2px dashed #CBD5E0',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#A0AEC0',
    marginBottom: '16px'
  },
  btnPrimary: {
    marginTop: '16px',
    width: '100%',
    padding: '12px',
    color: '#FFF',
    border: 'none',
    borderRadius: '6px',
    fontSize: '1rem',
    fontWeight: '600'
  },
  btnSuccess: {
    marginTop: '16px',
    width: '100%',
    padding: '14px',
    backgroundColor: '#2F855A',
    color: '#FFF',
    border: 'none',
    borderRadius: '6px',
    fontSize: '1rem',
    fontWeight: 'bold',
    cursor: 'pointer'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  label: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#4A5568'
  },
  input: {
    padding: '8px 12px',
    borderRadius: '6px',
    border: '1px solid #CBD5E0',
    fontSize: '0.95rem'
  }
};