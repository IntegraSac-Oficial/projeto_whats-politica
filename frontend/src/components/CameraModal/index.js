import React, { useState, useEffect } from 'react';
import Modal from 'react-modal';
import Camera, { FACING_MODES } from 'react-html5-camera-photo';
import 'react-html5-camera-photo/build/css/index.css';
import './CameraModal.css';

Modal.setAppElement('#root');

const customStyles = {
  overlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    zIndex: 99999,
  },
  content: {
    width: '90%',
    height: 'auto',
    maxWidth: '480px',
    maxHeight: '90vh',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    borderRadius: '12px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)',
    border: 'none',
    padding: '0',
    background: '#000',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    overflow: 'hidden',
  },
};

const ModalCamera = ({ isOpen, onRequestClose, onCapture }) => {
  const [capturedImage, setCapturedImage] = useState(null);
  const [facingMode, setFacingMode] = useState(FACING_MODES.ENVIRONMENT);
  const [hasMobileCamera, setHasMobileCamera] = useState(false);

  useEffect(() => {
    const checkDeviceCamera = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cameras = devices.filter(device => device.kind === 'videoinput');

        const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
        setHasMobileCamera(cameras.length > 0 && isMobile);

        if (cameras.length > 0 && isMobile) {
          setFacingMode(FACING_MODES.ENVIRONMENT);
        } else {
          setFacingMode(FACING_MODES.USER);
        }
      } catch (error) {
        console.error('Erro ao detectar câmeras:', error);
      }
    };

    if (isOpen) {
      checkDeviceCamera();
    }
  }, [isOpen]);

  const handleTakePhoto = (dataUri) => {
    setCapturedImage(dataUri);
  };

  const handleConfirm = () => {
    fetch(capturedImage)
      .then((res) => res.blob())
      .then((blob) => {
        onCapture(blob);
        resetCamera();
        onRequestClose();
      });
  };

  const resetCamera = () => {
    setCapturedImage(null);
  };

  const toggleCamera = () => {
    setFacingMode(
      facingMode === FACING_MODES.ENVIRONMENT
        ? FACING_MODES.USER
        : FACING_MODES.ENVIRONMENT
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onRequestClose}
      style={customStyles}
      contentLabel="Modal de Câmera"
    >
      <div className="camera-container">
        {!capturedImage ? (
          <>
            <Camera
              onTakePhoto={handleTakePhoto}
              idealFacingMode={facingMode}
              isImageMirror={facingMode === FACING_MODES.USER}
              isDisplayStartCameraError={true}
              isFullscreen={false}
            />
            <div className="camera-controls">
              <button
                className="camera-button close-button"
                onClick={onRequestClose}
                aria-label="Fechar"
              >
                <span>✕</span>
              </button>

              {hasMobileCamera && (
                <button
                  className="camera-button switch-button"
                  onClick={toggleCamera}
                  aria-label="Alternar câmera"
                >
                  <span>⟲</span>
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="preview-container">
            <img
              src={capturedImage}
              alt="Foto capturada"
              className="captured-image"
            />
            <div className="preview-controls">
              <button
                className="preview-button cancel-button"
                onClick={resetCamera}
                aria-label="Cancelar"
              >
                Cancelar
              </button>
              <button
                className="preview-button confirm-button"
                onClick={handleConfirm}
                aria-label="Confirmar"
              >
                Confirmar
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ModalCamera;
