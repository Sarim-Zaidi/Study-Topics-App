import React, { useState } from 'react';
// import { Stack } from 'expo-router';
import { ActivityIndicator, Alert, AppState, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase'; // Apni connection file import ki
// import { NavigationContainer } from '@react-navigation/native';

// Ye function Supabase ko batayega ke refresh mat karo agar app band ho (Performance trick) to check if the user is active and refresh the session accordingly.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});

export default function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false); // Loading ghumane ke liye

  // --- LOGIN FUNCTION ---
  async function signInWithEmail() {
    setLoading(true);
    // Supabase se pucha: "Kya ye banda exist karta hai?"
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(), // Extra spaces hatao,
      password: password,
    });
    
    if (error) Alert.alert(error.message); // Agar galti hui to batao
     // Agar sahi hai to Home screen pe le jao
    setLoading(false);
  }

  // --- SIGNUP FUNCTION ---
  async function signUpWithEmail() {
    setLoading(true);
    // Supabase ko bola: "Naya banda register karo"
    const {
      data: { session },
      error,
    } = await supabase.auth.signUp({
      email: email.trim(), // Extra spaces hatao
      password: password,
    });

    if (error) Alert.alert(error.message);
    // Supabase security ke liye email confirm karne ko bolta hai
    else if (!session) Alert.alert('Check your inbox for email verification!');
    
    setLoading(false);
  }

  return (
    // <NavigationContainer>
      /* <Stack.Navigator> */

      /* <Stack.Screen name="Login" component={LoginScreen}/> */
    <View style={styles.container}>
      <Text style={styles.header}>🚀 Interview Prep</Text>
      <Text style={styles.subHeader}>Sign in to start tracking</Text>

      <View style={[styles.verticallySpaced, styles.mt20]}>
        <TextInput
          onChangeText={(text) => setEmail(text)}
          value={email}
          placeholder="email@address.com"
          autoCapitalize={'none'}
          style={styles.input}
        />
      </View>

      <View style={styles.verticallySpaced}>
        <TextInput
          onChangeText={(text) => setPassword(text)}
          value={password}
          secureTextEntry={true} // Password chupao
          placeholder="Password"
          autoCapitalize={'none'}
          style={styles.input}
        />
      </View>

      {/* Buttons */}
      <View style={[styles.verticallySpaced, styles.mt20]}>
        <TouchableOpacity 
            style={[styles.button, {backgroundColor: '#007AFF'}]} 
            onPress={() => signInWithEmail()} 
            disabled={loading}
        >
            {loading ? <ActivityIndicator color="#fff"/> : <Text style={styles.btnText}>Sign In</Text>}
        </TouchableOpacity>
      </View>

      <View style={styles.verticallySpaced}>
        <TouchableOpacity 
            style={[styles.button, {backgroundColor: '#34C759'}]} 
            onPress={() => signUpWithEmail()} 
            disabled={loading}
        >
             <Text style={styles.btnText}>Sign Up</Text>
        </TouchableOpacity>
      </View>
    </View>
    // </Stack.Navigator>
    // </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, // Poori screen lega
    padding: 20,
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  header: {
    fontSize: 30,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subHeader: {
    fontSize: 16,
    color: 'gray',
    marginBottom: 30,
    textAlign: 'center',
  },
  verticallySpaced: {
    paddingTop: 4,
    paddingBottom: 4,
    alignSelf: 'stretch',
  },
  mt20: {
    marginTop: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 15,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 10,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  }
});