import React from 'react';
import { Button, SafeAreaView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const App: React.FC = () => {
  const handleEmergencyCall = () => {
    // TODO: integrate with native dialer / emergency routing backend.
    console.log('Emergency call pressed');
  };

  return (
    <SafeAreaView style={{ flex: 1, padding: 24 }}>
      <StatusBar style="auto" />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 24, fontWeight: '600', marginBottom: 16 }}>
          Brain Twin – Patient
        </Text>
        <Text style={{ marginBottom: 24 }}>
          You will receive real-time alerts here when high seizure risk is detected.
        </Text>

        <Button title="Emergency Call" color="#d32f2f" onPress={handleEmergencyCall} />
      </View>
    </SafeAreaView>
  );
};

export default App;
