import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { launchCamera, launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';

interface ImagePickerProps {
  onImageSelected: (data: { uri: string; base64?: string; name?: string; type?: string }) => void;
  maxSizeMB?: number;
  allowedTypes?: string[];
  previewUrl?: string;
  uploadProgress?: number | null;
}

export default function ImagePickerComponent({
  onImageSelected,
  maxSizeMB = 5,
  allowedTypes = ['image/jpeg', 'image/png'],
  previewUrl,
  uploadProgress = null,
}: ImagePickerProps) {
  const [localUri, setLocalUri] = useState<string | null>(null);

  const handleResponse = (response: ImagePickerResponse) => {
    if (response.didCancel) {
      console.log('User cancelled image selection');
      return;
    }

    if (response.errorMessage) {
      Alert.alert('Selection Error', response.errorMessage);
      return;
    }

    const file = response.assets?.[0];
    if (!file || !file.uri) {
      Alert.alert('Error', 'No asset returned from picker.');
      return;
    }

    // Size Validation
    const sizeInMB = file.fileSize ? file.fileSize / (1024 * 1024) : 0;
    if (file.fileSize && sizeInMB > maxSizeMB) {
      Alert.alert(
        'File Too Large',
        `The selected file is ${sizeInMB.toFixed(2)} MB. Maximum allowed size is ${maxSizeMB} MB.`
      );
      return;
    }

    // Type Validation
    const fileType = file.type || 'image/jpeg';
    if (allowedTypes.length > 0 && !allowedTypes.includes(fileType)) {
      Alert.alert(
        'Unsupported Format',
        `The file format must be one of: ${allowedTypes.join(', ')}`
      );
      return;
    }

    // Selection OK
    setLocalUri(file.uri);
    onImageSelected({
      uri: file.uri,
      base64: file.base64,
      name: file.fileName,
      type: fileType,
    });
  };

  const selectFromGallery = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.8,
        includeBase64: true,
      },
      handleResponse
    );
  };

  const takePhoto = () => {
    launchCamera(
      {
        mediaType: 'photo',
        quality: 0.8,
        includeBase64: true,
      },
      handleResponse
    );
  };

  const displayUri = localUri || previewUrl;

  return (
    <View style={styles.container}>
      <View style={styles.previewContainer}>
        {displayUri ? (
          <Image source={{ uri: displayUri }} style={styles.previewImage} resizeMode="cover" />
        ) : (
          <View style={styles.placeholderBox}>
            <Text style={styles.placeholderEmoji}>📸</Text>
            <Text style={styles.placeholderText}>No Image Selected</Text>
            <Text style={styles.limitText}>Max Size: {maxSizeMB}MB (JPEG/PNG)</Text>
          </View>
        )}

        {/* Upload Progress Overlay */}
        {uploadProgress !== null && uploadProgress >= 0 && uploadProgress < 100 && (
          <View style={styles.progressOverlay}>
            <ActivityIndicator size="small" color="#10b981" />
            <Text style={styles.progressText}>Uploading: {uploadProgress}%</Text>
          </View>
        )}
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.actionBtn} onPress={takePhoto}>
          <Text style={styles.btnEmoji}>📷</Text>
          <Text style={styles.btnText}>Take Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionBtn, styles.galleryBtn]} onPress={selectFromGallery}>
          <Text style={styles.btnEmoji}>🖼️</Text>
          <Text style={styles.btnText}>Gallery</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
    alignItems: 'center',
    width: '100%',
  },
  previewContainer: {
    width: '100%',
    height: 180,
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  placeholderBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  placeholderEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  placeholderText: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600',
  },
  limitText: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 4,
  },
  progressOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressText: {
    color: '#10b981',
    fontWeight: '700',
    fontSize: 12,
    marginTop: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    height: 44,
    marginRight: 6,
  },
  galleryBtn: {
    marginRight: 0,
    marginLeft: 6,
  },
  btnEmoji: {
    fontSize: 16,
    marginRight: 8,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
