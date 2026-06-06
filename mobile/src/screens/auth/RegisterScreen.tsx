import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { apiService } from '../../api/client';

export default function RegisterScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false);
  const [licenseFile, setLicenseFile] = useState<{ filename: string; base64: string } | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      storeName: '',
      proprietorName: '',
      mobile: '',
      address: '',
      pincode: '',
      drugLicenseNo: '',
    },
  });

  const simulateFileUpload = () => {
    // Simulate picking a drug license file (image/PDF)
    const mockFile = {
      filename: `drug_license_${Date.now()}.pdf`,
      base64: 'data:application/pdf;base64,JVBERi0xLjQKJdPr6eEKMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nIC9QYWdlcyAyIDAgUiA+PgplbmRvYmo=', // mock pdf header
    };
    setLicenseFile(mockFile);
    Alert.alert('File Attached 📄', `${mockFile.filename} has been uploaded successfully.`);
  };

  const onSubmit = async (data: any) => {
    if (!licenseFile) {
      Alert.alert('Error', 'Please upload your Drug License document.');
      return;
    }

    setLoading(true);
    try {
      const response = await apiService.post('/retailer/register', {
        storeName: data.storeName,
        proprietorName: data.proprietorName,
        mobile: data.mobile,
        address: data.address,
        pincode: data.pincode,
        drugLicenseNo: data.drugLicenseNo,
        drugLicenseFile: licenseFile,
      });

      if (response.data?.success) {
        Alert.alert(
          'Registration Submitted! 🎉',
          'Your request is pending distributor review. You will receive an SMS once approved.',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('Login'),
            },
          ]
        );
      } else {
        Alert.alert('Error', response.data?.error?.message || 'Failed to submit registration.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error?.message || 'Failed to connect to authentication server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>← Back to Login</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Join PharmaB2B 💊</Text>
          <Text style={styles.subtitle}>Register your pharmacy in under 60 seconds.</Text>
        </View>

        <View style={styles.card}>
          {/* Shop Name */}
          <Text style={styles.inputLabel}>Shop / Store Name *</Text>
          <Controller
            control={control}
            name="storeName"
            rules={{ required: 'Store name is required', minLength: { value: 2, message: 'Too short' } }}
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                testID="store_name_input"
                style={styles.input}
                placeholder="e.g. Udaipur Medicals"
                placeholderTextColor="#64748b"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.storeName && <Text style={styles.errorText}>{errors.storeName.message}</Text>}

          {/* Owner Name */}
          <Text style={styles.inputLabel}>Proprietor / Owner Name *</Text>
          <Controller
            control={control}
            name="proprietorName"
            rules={{ required: 'Owner name is required', minLength: { value: 2, message: 'Too short' } }}
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                testID="owner_name_input"
                style={styles.input}
                placeholder="e.g. Rajesh Kumar"
                placeholderTextColor="#64748b"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.proprietorName && <Text style={styles.errorText}>{errors.proprietorName.message}</Text>}

          {/* Mobile Number */}
          <Text style={styles.inputLabel}>Phone Number *</Text>
          <Controller
            control={control}
            name="mobile"
            rules={{
              required: 'Phone number is required',
              pattern: { value: /^[6-9]\d{9}$/, message: 'Must be a valid 10-digit number' },
            }}
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={styles.phoneInputContainer}>
                <Text style={styles.countryCode}>+91</Text>
                <TextInput
                  testID="phone_input"
                  style={styles.phoneInput}
                  placeholder="98765 43210"
                  placeholderTextColor="#64748b"
                  keyboardType="phone-pad"
                  maxLength={10}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              </View>
            )}
          />
          {errors.mobile && <Text style={styles.errorText}>{errors.mobile.message}</Text>}

          {/* Full Address */}
          <Text style={styles.inputLabel}>Full Address *</Text>
          <Controller
            control={control}
            name="address"
            rules={{ required: 'Address is required', minLength: { value: 10, message: 'Minimum 10 characters' } }}
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                testID="address_input"
                style={[styles.input, styles.textArea]}
                placeholder="e.g. 45, Bapu Bazaar, Udaipur"
                placeholderTextColor="#64748b"
                multiline={true}
                numberOfLines={3}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.address && <Text style={styles.errorText}>{errors.address.message}</Text>}

          {/* Pincode */}
          <Text style={styles.inputLabel}>Pincode *</Text>
          <Controller
            control={control}
            name="pincode"
            rules={{
              required: 'Pincode is required',
              pattern: { value: /^[1-9]\d{5}$/, message: 'Must be a valid 6-digit Indian pincode' },
            }}
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                testID="pincode_input"
                style={styles.input}
                placeholder="e.g. 302001"
                placeholderTextColor="#64748b"
                keyboardType="numeric"
                maxLength={6}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.pincode && <Text style={styles.errorText}>{errors.pincode.message}</Text>}

          {/* Drug License Number */}
          <Text style={styles.inputLabel}>Drug License Number *</Text>
          <Controller
            control={control}
            name="drugLicenseNo"
            rules={{ required: 'Drug license number is required' }}
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                testID="license_number_input"
                style={styles.input}
                placeholder="e.g. DL-UDA-12345"
                placeholderTextColor="#64748b"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            )}
          />
          {errors.drugLicenseNo && <Text style={styles.errorText}>{errors.drugLicenseNo.message}</Text>}

          {/* File Upload Button */}
          <Text style={styles.inputLabel}>Drug License Document (Image/PDF) *</Text>
          <TouchableOpacity
            testID="upload_license_button"
            onPress={simulateFileUpload}
            style={[styles.uploadButton, licenseFile ? styles.uploaded : null]}
          >
            <Text style={styles.uploadButtonText}>
              {licenseFile ? '📄 Change License File' : '📤 Upload License File'}
            </Text>
          </TouchableOpacity>
          {licenseFile && (
            <Text style={styles.fileNameText}>Attached: {licenseFile.filename}</Text>
          )}

          {/* Submit Button */}
          <TouchableOpacity
            testID="submit_registration_button"
            style={styles.submitButton}
            onPress={handleSubmit(onSubmit)}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitButtonText}>Submit Registration</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  scrollContent: {
    padding: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 30,
  },
  header: {
    marginBottom: 24,
  },
  backButton: {
    marginBottom: 16,
  },
  backText: {
    color: '#0ea5e9',
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 28,
    fontWeight: '950',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 40,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#cbd5e1',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    color: '#ffffff',
    fontSize: 15,
    paddingHorizontal: 16,
    height: 48,
  },
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    height: 48,
    paddingHorizontal: 16,
  },
  countryCode: {
    color: '#94a3b8',
    fontSize: 15,
    fontWeight: '700',
    marginRight: 8,
  },
  phoneInput: {
    color: '#ffffff',
    fontSize: 15,
    flex: 1,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
    paddingVertical: 12,
  },
  uploadButton: {
    backgroundColor: '#334155',
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#0ea5e9',
    marginTop: 4,
  },
  uploaded: {
    borderColor: '#10b981',
    backgroundColor: '#064e3b',
  },
  uploadButtonText: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: '700',
  },
  fileNameText: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: '#0ea5e9',
    height: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '750',
  },
  errorText: {
    color: '#f87171',
    fontSize: 12,
    marginTop: 4,
  },
});
