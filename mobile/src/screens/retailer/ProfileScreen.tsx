import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from '../../utils/translations';
import appConfig from '../../../app.json';
import ImagePickerComponent from '../../components/ImagePicker';
import DocumentViewer from '../../components/DocumentViewer';
import { uploadImage } from '../../services/upload';
import { notificationService } from '../../services/notification';

export default function ProfileScreen({ navigation }: any) {
  const { user, language, setLanguage, logout } = useAuthStore();
  const t = useTranslation(language);

  // Upload and editing state
  const [isEditing, setIsEditing] = useState(false);
  const [drugLicenseUrl, setDrugLicenseUrl] = useState<string>('https://pub-mock-domain.r2.dev/licenses/sample-license.pdf');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [viewerVisible, setViewerVisible] = useState(false);

  const toggleLanguage = () => {
    const nextLang = language === 'en' ? 'hi' : 'en';
    setLanguage(nextLang);
    Alert.alert(
      nextLang === 'hi' ? 'भाषा परिवर्तित' : 'Language Changed',
      nextLang === 'hi' ? 'ऐप की भाषा हिंदी में बदल दी गई है।' : 'App language has been switched to English.'
    );
  };

  const handleImageSelected = async (fileData: any) => {
    setUploadProgress(0);
    try {
      // Upload using R2 presigned URL pipeline
      const uploadedUrl = await uploadImage(fileData.uri, 'licenses', (progress) => {
        setUploadProgress(progress);
      });
      setDrugLicenseUrl(uploadedUrl);
      Alert.alert('Upload Successful', 'Your new drug license file has been uploaded to secure storage.');
    } catch (err: any) {
      Alert.alert('Upload Failed', err.message || 'An error occurred during file transfer.');
    } finally {
      setUploadProgress(null);
    }
  };

  const handleEditProfile = () => {
    setIsEditing(true);
  };

  const handleSaveProfile = () => {
    setIsEditing(false);
    Alert.alert(
      language === 'hi' ? 'बदलाव सुरक्षित' : 'Changes Saved',
      language === 'hi'
        ? 'आपके केवाईसी दस्तावेज़ थोक विक्रेता को समीक्षा के लिए सबमिट कर दिए गए हैं।'
        : 'Your updated drug license and profile credentials have been submitted for review.'
    );
  };

  const displayMobile = user?.mobile || '9999999999';

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('profile')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile Card */}
        <View style={styles.card}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>🏪</Text>
          </View>
          <Text style={styles.storeName}>Capsulit Medical Udaipur</Text>
          <Text style={styles.proprietorName}>Proprietor: Rishabh Agarwal</Text>
          <Text style={styles.mobileNo}>+91 {displayMobile}</Text>
        </View>

        {/* KYC Credentials */}
        <Text style={styles.sectionTitle}>{language === 'hi' ? 'दस्तावेज़ एवं केवाईसी' : 'KYC & Credentials'}</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>{t('gstin')}</Text>
            <Text style={styles.value}>08AAAAA1111A1Z1</Text>
          </View>
          <View style={styles.divider} />
          
          <View style={styles.row}>
            <Text style={styles.label}>{t('drugLicense')}</Text>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.value, styles.statusVerified]}>VERIFIED</Text>
              {drugLicenseUrl ? (
                <TouchableOpacity onPress={() => setViewerVisible(true)} style={styles.viewDocLink}>
                  <Text style={styles.viewDocLinkText}>📄 View License Document</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {isEditing && (
            <View style={styles.pickerSection}>
              <Text style={styles.pickerLabel}>Update Drug License Document:</Text>
              <ImagePickerComponent
                onImageSelected={handleImageSelected}
                maxSizeMB={5}
                allowedTypes={['image/jpeg', 'image/png', 'application/pdf']}
                uploadProgress={uploadProgress}
              />
            </View>
          )}

          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>{t('pincode')}</Text>
            <Text style={styles.value}>313001</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>{t('address')}</Text>
            <Text style={styles.addressText}>101, Shastri Circle, Sector 6, Udaipur, Rajasthan</Text>
          </View>
        </View>

        {/* Bank & Settlement Details */}
        <Text style={styles.sectionTitle}>{language === 'hi' ? 'बैंक एवं सेटलमेंट विवरण' : 'Settlement & Bank Details'}</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>{t('bankAccount')}</Text>
            <Text style={styles.value}>************1234</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>{t('upiId')}</Text>
            <Text style={styles.value}>capsulit***@okaxis</Text>
          </View>
        </View>

        {/* Language preference selector */}
        <Text style={styles.sectionTitle}>{t('languageToggle')}</Text>
        <TouchableOpacity style={styles.languageBtn} onPress={toggleLanguage}>
          <Text style={styles.languageBtnText}>
            {language === 'en' ? '🇮🇳 switch to हिंदी (Hindi)' : '🇬🇧 switch to English'}
          </Text>
        </TouchableOpacity>

        {/* Action button triggers */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.ledgerBtn} onPress={() => navigation.navigate('Ledger')}>
            <Text style={styles.ledgerBtnText}>{t('ledger')}</Text>
          </TouchableOpacity>

          {isEditing ? (
            <TouchableOpacity style={[styles.editBtn, { backgroundColor: '#10b981' }]} onPress={handleSaveProfile}>
              <Text style={styles.editBtnText}>
                {language === 'hi' ? 'बदलाव सुरक्षित करें' : 'Save Changes'}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.editBtn} onPress={handleEditProfile}>
              <Text style={styles.editBtnText}>
                {language === 'hi' ? 'प्रोफ़ाइल बदलें' : 'Edit Profile Credentials'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Text style={styles.logoutBtnText}>{t('signOut')}</Text>
          </TouchableOpacity>
        </View>

        {/* Developer Push Simulation tools */}
        <Text style={styles.sectionTitle}>Dev Tools: Simulate Push Notifications</Text>
        <View style={styles.card}>
          <TouchableOpacity
            testID="sim_verified"
            style={styles.devSimBtn}
            onPress={() => {
              notificationService.simulateNotification(
                'Account Verified',
                'Your account is verified. Start ordering!',
                { retailerId: 'ret_1' }
              );
            }}
          >
            <Text style={styles.devSimBtnText}>🔔 Simulate Account Verified</Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID="sim_accepted"
            style={[styles.devSimBtn, { marginTop: 10, backgroundColor: '#c2185b' }]}
            onPress={() => {
              // Simulate Order Accepted notification
              notificationService.simulateNotification(
                'Order Accepted',
                'Order #ord_123456 has been accepted and is being processed.',
                { orderId: 'ord_123456' }
              );
            }}
          >
            <Text style={styles.devSimBtnText}>📦 Simulate Order Accepted</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.versionFooter}>
          v{appConfig.version} (Build {appConfig.build})
        </Text>
      </ScrollView>

      {/* Document Viewer Modal */}
      <DocumentViewer
        url={drugLicenseUrl}
        title="Drug License File"
        visible={viewerVisible}
        onClose={() => setViewerVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 30,
  },
  storeName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
    textAlign: 'center',
  },
  proprietorName: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '500',
  },
  mobileNo: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 2,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginTop: 16,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  label: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
    flex: 1,
  },
  value: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '700',
    textAlign: 'right',
  },
  statusVerified: {
    color: '#388e3c',
    fontWeight: '800',
  },
  addressText: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1.5,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
  },
  languageBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#1976d2',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  languageBtnText: {
    color: '#1976d2',
    fontSize: 14,
    fontWeight: '700',
  },
  actions: {
    marginTop: 16,
  },
  editBtn: {
    backgroundColor: '#1976d2',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#1976d2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  editBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  logoutBtn: {
    backgroundColor: '#fde8e8',
    borderWidth: 1,
    borderColor: '#fca5a5',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtnText: {
    color: '#d32f2f',
    fontSize: 14,
    fontWeight: '700',
  },
  ledgerBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#1976d2',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  ledgerBtnText: {
    color: '#1976d2',
    fontSize: 14,
    fontWeight: '700',
  },
  versionFooter: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 24,
    fontWeight: '500',
  },
  viewDocLink: {
    marginTop: 4,
  },
  viewDocLinkText: {
    color: '#1976d2',
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  pickerSection: {
    marginTop: 16,
    width: '100%',
  },
  pickerLabel: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  devSimBtn: {
    backgroundColor: '#0ea5e9',
    borderRadius: 8,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  devSimBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
