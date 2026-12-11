import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { AuthContext } from '../store/AuthContext';
import { COLORS } from '../theme/colors';

export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({ 
    name: '', 
    email: '', 
    password: '', 
    department: 'Computer Science', 
    year: '2', 
    rollNumber: '',
    phoneNumber: '',
    cgpa: '8.0'
  });
  const { register } = useContext(AuthContext);

  const handleRegister = () => {
    if (!form.name || !form.email || !form.password || !form.rollNumber) {
      Alert.alert('Required Fields', 'Please fill name, email, roll number, and password.');
      return;
    }
    register({ ...form, role: 'user' });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Join ACE Platform</Text>
      <Text style={styles.subtitle}>AI Enabled College Communication & Events</Text>
      
      <View style={styles.form}>
        <Text style={styles.label}>Full Name *</Text>
        <TextInput 
          style={styles.input} 
          placeholder="e.g. John Doe" 
          value={form.name}
          onChangeText={(v) => setForm({...form, name: v})}
        />
        
        <Text style={styles.label}>Roll Number *</Text>
        <TextInput 
          style={styles.input} 
          placeholder="e.g. 21A91A0501" 
          value={form.rollNumber}
          onChangeText={(v) => setForm({...form, rollNumber: v})}
        />

        <Text style={styles.label}>Phone Number</Text>
        <TextInput 
          style={styles.input} 
          placeholder="e.g. 9876543210" 
          keyboardType="phone-pad"
          value={form.phoneNumber}
          onChangeText={(v) => setForm({...form, phoneNumber: v})}
        />
        
        <Text style={styles.label}>Email Address *</Text>
        <TextInput 
          style={styles.input} 
          placeholder="student@college.edu" 
          keyboardType="email-address"
          autoCapitalize="none"
          value={form.email}
          onChangeText={(v) => setForm({...form, email: v})}
        />
        
        <Text style={styles.label}>Password (min 6 chars) *</Text>
        <TextInput 
          style={styles.input} 
          placeholder="••••••••" 
          secureTextEntry
          value={form.password}
          onChangeText={(v) => setForm({...form, password: v})}
        />
        
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1.5 }}>
            <Text style={styles.label}>Department *</Text>
            <TextInput 
              style={styles.input} 
              placeholder="e.g. Computer Science" 
              value={form.department}
              onChangeText={(v) => setForm({...form, department: v})}
            />
          </View>
          <View style={{ flex: 0.8 }}>
            <Text style={styles.label}>Year *</Text>
            <TextInput 
              style={styles.input} 
              placeholder="1-4" 
              keyboardType="numeric"
              value={form.year}
              onChangeText={(v) => setForm({...form, year: v})}
            />
          </View>
          <View style={{ flex: 0.9 }}>
            <Text style={styles.label}>CGPA *</Text>
            <TextInput 
              style={styles.input} 
              placeholder="8.0" 
              keyboardType="numeric"
              value={form.cgpa}
              onChangeText={(v) => setForm({...form, cgpa: v})}
            />
          </View>
        </View>
        
        <TouchableOpacity style={styles.button} onPress={handleRegister}>
          <Text style={styles.buttonText}>Register Account</Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={() => navigation.navigate('Login')} style={{marginTop: 15}}>
          <Text style={styles.link}>Already have an account? Log In</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.darkNavy,
    justifyContent: 'center',
    padding: 20,
    paddingVertical: 35
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 20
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
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.darkNavy,
    marginBottom: 4,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    backgroundColor: '#F8FAFC',
    color: COLORS.textMain,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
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
    fontSize: 14,
  },
});
