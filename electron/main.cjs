const { app, BrowserWindow, shell, ipcMain } = require('electron')
const path = require('node:path')
const http = require('node:http')

let mainWindow = null
let nitroServerProcess = null

const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged

function createWindow(targetUrl) {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    title: 'SmartReport Enterprise - Analítica & Reportería',
    backgroundColor: '#090a0f',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false
    }
  })

  // Abrir enlaces externos en el navegador por defecto del sistema
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  mainWindow.loadURL(targetUrl)

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// Función utilitaria para verificar si el servidor local ya está respondiendo peticiones HTTP
function waitForServer(port, maxAttempts = 50, intervalMs = 200) {
  return new Promise((resolve, reject) => {
    let attempts = 0
    const check = () => {
      attempts++
      const req = http.get(`http://127.0.0.1:${port}`, (res) => {
        // Cualquier código HTTP de respuesta indica que el servidor ya levantó el socket
        resolve(true)
      })
      req.on('error', (err) => {
        if (attempts >= maxAttempts) {
          reject(new Error(`El servidor en el puerto ${port} no respondió en ${maxAttempts * intervalMs}ms`))
        } else {
          setTimeout(check, intervalMs)
        }
      })
      req.setTimeout(intervalMs, () => {
        req.destroy()
        if (attempts >= maxAttempts) {
          reject(new Error(`Timeout esperando al servidor en puerto ${port}`))
        } else {
          setTimeout(check, intervalMs)
        }
      })
    }
    check()
  })
}

// Iniciar aplicación
app.whenReady().then(async () => {
  const port = process.env.PORT || 3000

  if (isDev) {
    try {
      await waitForServer(port, 25, 200)
    } catch (e) {
      console.warn('Servidor de desarrollo no respondió de inmediato, cargando ventana...')
    }
    createWindow(`http://localhost:${port}`)
  } else {
    // En producción empaquetada: ejecutar el servidor Nitro integrado
    try {
      const serverEntry = path.join(__dirname, '../.output/server/index.mjs')
      process.env.NITRO_PORT = port.toString()
      process.env.ELECTRON = 'true'
      
      // Importar e inicializar el servidor Nitro
      await import('file://' + serverEntry.replace(/\\/g, '/'))
      
      // Esperar activamente a que el servidor esté listo antes de abrir la UI
      await waitForServer(port, 40, 200)
      createWindow(`http://localhost:${port}`)
    } catch (err) {
      console.error('Error al iniciar servidor Nitro en Electron:', err)
      // Si falla la inicialización interna, abrir la ventana igualmente para que muestre el estado
      createWindow(`http://localhost:${port}`)
    }
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow(`http://localhost:${process.env.PORT || 3000}`)
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
