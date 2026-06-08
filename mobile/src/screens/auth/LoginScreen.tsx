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
import { zodResolver } from '@hookform/resolvers/zod';
import { mobileSchema } from '../../utils/validation';
import { apiService, setMockModeState, setClientBaseURL } from '../../api/client';
import { storageService } from '../../utils/storage';
import appConfig from '../../../app.json';

export default function LoginScreen({ navigation }: any) {
  const [loading, setLoading] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [lastTap, setLastTap] = useState(0);

  const showEnvironmentSelection = () => {
    const currentEnv = storageService.getEnvironment() || (__DEV__ ? 'local' : 'production');
    Alert.alert(
      '🌐 Select API Server',
      `Current: ${currentEnv.toUpperCase()}`,
      [
        {
          text: 'Local Backend (10.0.2.2:5000)',
          onPress: () => {
            storageService.setEnvironment('local');
            setClientBaseURL('local');
            Alert.alert('Success', 'API environment switched to Local Backend.');
          },
        },
        {
          text: 'Production Backend (Render)',
          onPress: () => {
            storageService.setEnvironment('production');
            setClientBaseURL('production');
            Alert.alert('Success', 'API environment switched to Production Backend.');
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const showDeveloperMenu = () => {
    const isMock = storageService.getMockMode();
    const env = storageService.getEnvironment() || (__DEV__ ? 'local' : 'production');

    Alert.alert(
      '🔧 Developer Settings',
      `Mock Mode: ${isMock ? 'ENABLED (Offline)' : 'DISABLED (Real DB)'}\nAPI Environment: ${isMock ? 'N/A (Mocked)' : env.toUpperCase()}\n\nSelect an option to configure:`,
      [
        {
          text: isMock ? 'Mock Mode: Disable' : 'Mock Mode: Enable',
          onPress: () => {
            const nextMock = !isMock;
            storageService.setMockMode(nextMock);
            setMockModeState(nextMock);
            Alert.alert('Success', `Mock Mode is now ${nextMock ? 'ENABLED (Offline)' : 'DISABLED (Real DB)'}.`);
          },
        },
        {
          text: 'API Server Environment',
          onPress: () => {
            if (isMock) {
              Alert.alert('Cannot Configure', 'API Server selection is disabled because Mock Mode is enabled. Disable Mock Mode first.');
              return;
            }
            showEnvironmentSelection();
          },
        },
        {
          text: 'Close',
          style: 'cancel',
        },
      ]
    );
  };

  const handleVersionTap = () => {
    const now = Date.now();
    if (now - lastTap > 2000) {
      setTapCount(1);
    } else {
      const nextCount = tapCount + 1;
      setTapCount(nextCount);
      if (nextCount === 7) {
        setTapCount(0);
        showDeveloperMenu();
      }
    }
    setLastTap(now);
  };

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(mobileSchema),
    defaultValues: {
      mobile: '',
    },
  });

  const onSubmit = async (data: { mobile: string }) => {
    setLoading(true);
    try {
      const response = await apiService.post('/auth/otp/send', { mobile: data.mobile });
      if (response.data?.success) {
        navigation.navigate('Otp', { mobile: data.mobile });
      } else {
        Alert.alert('Error', response.data?.error?.message || 'Failed to dispatch OTP. Please retry.');
      }
    } catch (err: any) {
      Alert.alert('Connection Error', 'Cannot reach backend server. Running in mock fallback mode.');
      // Fallback inside client mock mode will succeed anyway
      navigation.navigate('Otp', { mobile: data.mobile });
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
          <Text style={styles.brandEmoji}>💊</Text>
          <Text style={styles.brandName}>{appConfig.displayName}</Text>
          <Text style={styles.welcomeText}>B2B Pharma Ordering</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sign In / Login</Text>
          <Text style={styles.cardSubtitle}>Enter your mobile number to receive a 6-digit OTP verification code.</Text>

          <Text style={styles.inputLabel}>Mobile Number</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.countryCode}>+91</Text>
            <Controller
              control={control}
              name="mobile"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  testID="mobile_input"
                  style={styles.input}
                  placeholder="99999 99999"
                  placeholderTextColor="#64748b"
                  keyboardType="phone-pad"
                  maxLength={10}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
          </View>
          {errors.mobile && <Text style={styles.errorText}>{errors.mobile.message}</Text>}

          {/* Quick instructions for demo roles */}
          <View style={styles.roleHintBox}>
            <Text style={styles.roleHintTitle}>💡 Demo Hint (Mock Mode):</Text>
            <Text style={styles.roleHint}>• Enter phone ending in <Text style={{fontWeight: '700'}}>9</Text> for <Text style={{color: '#f59e0b', fontWeight: '700'}}>ADMIN</Text></Text>
            <Text style={styles.roleHint}>• Enter phone ending in <Text style={{fontWeight: '700'}}>8</Text> for <Text style={{color: '#10b981', fontWeight: '700'}}>DISTRIBUTOR</Text></Text>
            <Text style={styles.roleHint}>• Enter phone ending in <Text style={{fontWeight: '700'}}>7</Text> for <Text style={{color: '#0ea5e9', fontWeight: '700'}}>PENDING RETAILER</Text></Text>
            <Text style={styles.roleHint}>• Enter any other phone for <Text style={{color: '#38bdf8', fontWeight: '700'}}>VERIFIED RETAILER</Text></Text>
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={handleSubmit(onSubmit)}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Send OTP</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            testID="register_link"
            style={styles.registerLink}
            onPress={() => navigation.navigate('Register')}
          >
            <Text style={styles.registerLinkText}>New Retailer? Request Access Here</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity activeOpacity={0.8} onPress={handleVersionTap}>
          <Text style={styles.versionFooter}>
            v{appConfig.version} (Build {appConfig.build})
          </Text>
        </TouchableOpacity>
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
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  brandEmoji: {
    fontSize: 54,
  },
  brandName: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 10,
    letterSpacing: 1,
  },
  welcomeText: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 8,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 18,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e2e8f0',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    height: 52,
    paddingHorizontal: 16,
  },
  countryCode: {
    fontSize: 16,
    fontWeight: '700',
    color: '#94a3b8',
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#ffffff',
    padding: 0,
  },
  errorText: {
    color: '#f87171',
    fontSize: 12,
    marginTop: 6,
    fontWeight: '600',
  },
  roleHintBox: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
    marginVertical: 18,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  roleHintTitle: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '700',
    marginBottom: 6,
  },
  roleHint: {
    fontSize: 11,
    color: '#64748b',
    lineHeight: 15,
    marginVertical: 1,
  },
  button: {
    backgroundColor: '#0ea5e9',
    borderRadius: 8,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  registerLink: {
    marginTop: 16,
    alignItems: 'center',
  },
  registerLinkText: {
    color: '#38bdf8',
    fontSize: 14,
    fontWeight: '600',
  },
  versionFooter: {
    fontSize: 12,
    color: '#475569',
    textAlign: 'center',
    marginTop: 24,
    fontWeight: '500',
  },
});
