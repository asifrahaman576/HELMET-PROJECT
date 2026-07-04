import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@styles/theme';

const AmbulanceListScreen: React.FC = () => {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Ambulance List Screen</Text>
            <Text style={styles.subtext}>Manage ambulance database here</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        padding: theme.spacing.md,
    },
    text: {
        fontSize: theme.typography.fontSize.xl,
        color: theme.colors.textPrimary,
        fontWeight: theme.typography.fontWeight.bold,
    },
    subtext: {
        fontSize: theme.typography.fontSize.base,
        color: theme.colors.textSecondary,
        marginTop: theme.spacing.sm,
    },
});

export default AmbulanceListScreen;
