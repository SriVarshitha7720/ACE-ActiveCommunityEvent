import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Modal, Alert, ActivityIndicator } from 'react-native';
import { AuthContext } from '../store/AuthContext';
import { COLORS } from '../theme/colors';
import api from '../api';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useContext(AuthContext);

  // Forgot Password Modal State
  const [isForgotModalVisible, setIsForgotModalVisible] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1: enter email, 2: enter code & new pass
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const toggleMode = (isAdmin) => {
    setIsAdminMode(isAdmin);
    if (isAdmin) {
      setEmail('admin@ace.com');
      setPassword('adminpassword');
    } else {
      setEmail('');
      setPassword('');
    }
  };

  const handleSendResetCode = async () => {
    if (!forgotEmail.trim()) {
      Alert.alert('Error', 'Please enter your registered email address.');
      return;
    }
    setForgotLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: forgotEmail });
      Alert.alert(
        'Code Generated', 
        `Your 6-digit reset code is: ${data.resetCode}\n(In production, this code is sent to your email).`
      );
      setResetCode(data.resetCode || '');
      setForgotStep(2);
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to request reset code');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetCode.trim() || !newPassword.trim()) {
      Alert.alert('Error', 'Please enter both the reset code and your new password.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long.');
      return;
    }
    setForgotLoading(true);
    try {
      await api.post('/auth/reset-password', {
        email: forgotEmail,
        resetCode,
        newPassword
      });
      Alert.alert('Success', 'Password has been successfully updated! You can now log in.');
      setIsForgotModalVisible(false);
      setForgotStep(1);
      setPassword(newPassword);
      setEmail(forgotEmail);
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to reset password');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <Text style={styles.title}>ACE</Text>
      <Text style={styles.subtitle}>Active Community Events & Campus Platform</Text>
      
      <View style={styles.form}>
        <View style={styles.toggleContainer}>
          <TouchableOpacity 
            style={[styles.toggleBtn, !isAdminMode && styles.toggleBtnActive]} 
            onPress={() => toggleMode(false)}
          >
            <Text style={[styles.toggleText, !isAdminMode && styles.toggleTextActive]}>Student</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.toggleBtn, isAdminMode && styles.toggleBtnActive]} 
            onPress={() => toggleMode(true)}
          >
            <Text style={[styles.toggleText, isAdminMode && styles.toggleTextActive]}>Admin</Text>
          </TouchableOpacity>
        </View>

        <TextInput 
          style={styles.input} 
          placeholder="Email address" 
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <View style={styles.passwordContainer}>
          <TextInput 
            style={styles.passwordInput} 
            placeholder="Password" 
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.showBtn}>
            <Text style={styles.showBtnText}>{showPassword ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        </View>

        {/* Forgot Password Link */}
        {!isAdminMode && (
          <TouchableOpacity 
            style={styles.forgotPassBtn}
            onPress={() => {
              setForgotEmail(email);
              setForgotStep(1);
              setIsForgotModalVisible(true);
            }}
          >
            <Text style={styles.forgotPassText}>Forgot password?</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity style={[styles.button, isAdminMode && { backgroundColor: COLORS.secondary }]} onPress={() => login(email, password)}>
          <Text style={styles.buttonText}>{isAdminMode ? 'Admin Sign In' : 'Sign In'}</Text>
        </TouchableOpacity>
        
        {!isAdminMode && (
          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={{marginTop: 15}}>
            <Text style={styles.link}>New Student? Create Account</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Forgot Password Modal */}
      <Modal visible={isForgotModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reset Account Password</Text>
            
            {forgotStep === 1 ? (
              <View>
                <Text style={styles.modalDesc}>
                  Enter your registered college email address to receive a 6-digit password verification code.
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="student@college.edu"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={forgotEmail}
                  onChangeText={setForgotEmail}
                />
                <TouchableOpacity 
                  style={styles.button} 
                  onPress={handleSendResetCode}
                  disabled={forgotLoading}
                >
                  {forgotLoading ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.buttonText}>Get Verification Code</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <Text style={styles.modalDesc}>
                  Enter the 6-digit code and your desired new password.
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="6-digit reset code"
                  keyboardType="numeric"
                  value={resetCode}
                  onChangeText={setResetCode}
                />
                <TextInput
                  style={[styles.input, { marginTop: 10 }]}
                  placeholder="New password (min 6 chars)"
                  secureTextEntry
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                <TouchableOpacity 
                  style={styles.button} 
                  onPress={handleResetPassword}
                  disabled={forgotLoading}
                >
                  {forgotLoading ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.buttonText}>Save New Password</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity 
              style={styles.cancelBtn} 
              onPress={() => setIsForgotModalVisible(false)}
            >
              <Text style={styles.cancelBtnText}>Back to Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.darkNavy,
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 44,
    fontWeight: 'bold',
    color: COLORS.white,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 30,
    marginTop: 4
  },
  form: {
    backgroundColor: COLORS.white,
    padding: 22,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 4,
    marginBottom: 18,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  toggleBtnActive: {
    backgroundColor: COLORS.white,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    elevation: 2,
  },
  toggleText: {
    fontWeight: 'bold',
    color: COLORS.textLight,
    fontSize: 14,
  },
  toggleTextActive: {
    color: COLORS.darkNavy,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#F8FAFC',
    color: COLORS.textMain,
    marginBottom: 12,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    marginBottom: 8,
  },
  passwordInput: {
    flex: 1,
    padding: 12,
    fontSize: 14,
    color: COLORS.textMain,
  },
  showBtn: {
    paddingHorizontal: 14,
  },
  showBtnText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: 12,
  },
  forgotPassBtn: {
    alignSelf: 'flex-end',
    marginBottom: 14,
  },
  forgotPassText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  buttonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  link: {
    color: COLORS.primary,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 22,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.darkNavy,
    marginBottom: 8,
    textAlign: 'center',
  },
  modalDesc: {
    fontSize: 13,
    color: COLORS.textLight,
    marginBottom: 14,
    textAlign: 'center',
    lineHeight: 18,
  },
  cancelBtn: {
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelBtnText: {
    color: COLORS.textLight,
    fontWeight: '600',
  }
});
