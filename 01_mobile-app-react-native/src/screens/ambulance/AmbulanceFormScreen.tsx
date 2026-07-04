import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@styles/theme';

const AmbulanceFormScreen: React.FC = () => {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Add/Edit Ambulance</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    text: {
        fontSize: theme.typography.fontSize.xl,
        color: theme.colors.textPrimary,
    },
});

export default AmbulanceFormScreen;
