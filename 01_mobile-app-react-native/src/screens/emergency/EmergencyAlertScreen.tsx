import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Dimensions,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { theme } from '@styles/theme';
import { RootStackParamList, EmergencyProtocolStage } from '@types/index';
import EmergencyProtocolService from '@services/EmergencyProtocolService';
import { EMERGENCY_TIMINGS } from '@config/constants';

type EmergencyAlertRouteProp = RouteProp<RootStackParamList, 'EmergencyAlert'>;

const { width, height } = Dimensions.get('window');

const EmergencyAlertScreen: React.FC = () => {
    const route = useRoute<EmergencyAlertRouteProp>();
    const navigation = useNavigation();

    const [currentStage, setCurrentStage] = useState<EmergencyProtocolStage>(
        EmergencyProtocolStage.ALARM,
    );
    const [remainingTime, setRemainingTime] = useState(0);
    const [pulseAnim] = useState(new Animated.Value(1));

    useEffect(() => {
        // Set up listeners
        EmergencyProtocolService.on('stage_changed', handleStageChange);
        EmergencyProtocolService.on('protocol_completed', handleProtocolCompleted);
        EmergencyProtocolService.on('protocol_cancelled', handleProtocolCancelled);

        // Start pulse animation
        startPulseAnimation();

        // Update timer
        const timer = setInterval(() => {
            const remaining = EmergencyProtocolService.getRemainingTime();
            setRemainingTime(Math.ceil(remaining / 1000));
        }, 100);

        return () => {
            EmergencyProtocolService.removeAllListeners();
            clearInterval(timer);
        };
    }, []);

    const startPulseAnimation = () => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.2,
                    duration: 500,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 500,
                    useNativeDriver: true,
                }),
            ]),
        ).start();
    };

    const handleStageChange = (stage: EmergencyProtocolStage) => {
        setCurrentStage(stage);
    };

    const handleProtocolCompleted = () => {
        navigation.goBack();
    };

    const handleProtocolCancelled = () => {
        navigation.goBack();
    };

    const handleCancel = async () => {
        await EmergencyProtocolService.cancelProtocol();
    };

    const getStageInfo = () => {
        switch (currentStage) {
            case EmergencyProtocolStage.ALARM:
                return {
                    title: 'CRASH DETECTED!',
                    description: 'Sounding alarm...',
                    icon: 'alert-circle',
                    color: theme.colors.danger,
                };
            case EmergencyProtocolStage.LOCATION_NOTIFICATION:
                return {
                    title: 'SHARING LOCATION',
                    description: 'Notifying emergency contacts...',
                    icon: 'map-marker-alert',
                    color: theme.colors.warning,
                };
            case EmergencyProtocolStage.VOICE_CALL_INIT:
                return {
                    title: 'PREPARING CALL',
                    description: 'Initializing emergency call...',
                    icon: 'phone-alert',
                    color: theme.colors.warning,
                };
            case EmergencyProtocolStage.FINAL_CANCEL:
                return {
                    title: 'FINAL WARNING',
                    description: 'Last chance to cancel!',
                    icon: 'alert-octagon',
                    color: theme.colors.danger,
                };
            case EmergencyProtocolStage.DISPATCHING:
                return {
                    title: 'CONTACTING AMBULANCE',
                    description: 'Dispatching emergency services...',
                    icon: 'ambulance',
                    color: theme.colors.primary,
                };
            default:
                return {
                    title: 'EMERGENCY',
                    description: '',
                    icon: 'alert',
                    color: theme.colors.danger,
                };
        }
    };

    const stageInfo = getStageInfo();

    return (
        <View style={styles.container}>
            {/* Background Gradient Effect */}
            <View style={[styles.background, { backgroundColor: stageInfo.color }]} />

            {/* Content */}
            <View style={styles.content}>
                {/* Icon */}
                <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                    <Icon name={stageInfo.icon} size={120} color={theme.colors.textPrimary} />
                </Animated.View>

                {/* Title */}
                <Text style={styles.title}>{stageInfo.title}</Text>

                {/* Description */}
                <Text style={styles.description}>{stageInfo.description}</Text>

                {/* Countdown Timer */}
                <View style={styles.timerContainer}>
                    <Text style={styles.timerLabel}>Time Remaining</Text>
                    <Text style={styles.timerValue}>{remainingTime}s</Text>
                </View>

                {/* Progress Bar */}
                <View style={styles.progressBarContainer}>
                    <View
                        style={[
                            styles.progressBar,
                            {
                                width: `${((EMERGENCY_TIMINGS.TOTAL_PROTOCOL_DURATION / 1000 - remainingTime) /
                                        (EMERGENCY_TIMINGS.TOTAL_PROTOCOL_DURATION / 1000)) *
                                    100
                                    }%`,
                            },
                        ]}
                    />
                </View>

                {/* Stage Indicators */}
                <View style={styles.stageIndicators}>
                    <StageIndicator
                        label="Alarm"
                        active={currentStage === EmergencyProtocolStage.ALARM}
                        completed={
                            currentStage !== EmergencyProtocolStage.ALARM &&
                            currentStage !== EmergencyProtocolStage.IDLE
                        }
                    />
                    <StageIndicator
                        label="Location"
                        active={currentStage === EmergencyProtocolStage.LOCATION_NOTIFICATION}
                        completed={
                            currentStage !== EmergencyProtocolStage.ALARM &&
                            currentStage !== EmergencyProtocolStage.LOCATION_NOTIFICATION &&
                            currentStage !== EmergencyProtocolStage.IDLE
                        }
                    />
                    <StageIndicator
                        label="Call"
                        active={currentStage === EmergencyProtocolStage.VOICE_CALL_INIT}
                        completed={
                            currentStage === EmergencyProtocolStage.FINAL_CANCEL ||
                            currentStage === EmergencyProtocolStage.DISPATCHING ||
                            currentStage === EmergencyProtocolStage.COMPLETED
                        }
                    />
                    <StageIndicator
                        label="Final"
                        active={currentStage === EmergencyProtocolStage.FINAL_CANCEL}
                        completed={
                            currentStage === EmergencyProtocolStage.DISPATCHING ||
                            currentStage === EmergencyProtocolStage.COMPLETED
                        }
                    />
                    <StageIndicator
                        label="Dispatch"
                        active={currentStage === EmergencyProtocolStage.DISPATCHING}
                        completed={currentStage === EmergencyProtocolStage.COMPLETED}
                    />
                </View>

                {/* Cancel Button */}
                <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={handleCancel}
                    activeOpacity={0.8}>
                    <Text style={styles.cancelButtonText}>I'M SAFE - CANCEL</Text>
                </TouchableOpacity>

                {/* Warning Text */}
                <Text style={styles.warningText}>
                    Tap "I'M SAFE" to cancel emergency protocol
                </Text>
            </View>
        </View>
    );
};

const StageIndicator: React.FC<{
    label: string;
    active: boolean;
    completed: boolean;
}> = ({ label, active, completed }) => (
    <View style={styles.stageIndicator}>
        <View
            style={[
                styles.stageCircle,
                active && styles.stageCircleActive,
                completed && styles.stageCircleCompleted,
            ]}>
            {completed && <Icon name="check" size={16} color={theme.colors.textPrimary} />}
        </View>
        <Text style={styles.stageLabel}>{label}</Text>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    background: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        opacity: 0.95,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: theme.spacing.xl,
    },
    title: {
        fontSize: theme.typography.fontSize['4xl'],
        fontWeight: theme.typography.fontWeight.extraBold,
        color: theme.colors.textPrimary,
        textAlign: 'center',
        marginTop: theme.spacing.xl,
        marginBottom: theme.spacing.md,
    },
    description: {
        fontSize: theme.typography.fontSize.xl,
        color: theme.colors.textPrimary,
        textAlign: 'center',
        marginBottom: theme.spacing.xl,
    },
    timerContainer: {
        alignItems: 'center',
        marginBottom: theme.spacing.lg,
    },
    timerLabel: {
        fontSize: theme.typography.fontSize.base,
        color: theme.colors.textPrimary,
        opacity: 0.8,
        marginBottom: theme.spacing.xs,
    },
    timerValue: {
        fontSize: theme.typography.fontSize['5xl'],
        fontWeight: theme.typography.fontWeight.extraBold,
        color: theme.colors.textPrimary,
    },
    progressBarContainer: {
        width: '100%',
        height: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        borderRadius: theme.borderRadius.full,
        overflow: 'hidden',
        marginBottom: theme.spacing.xl,
    },
    progressBar: {
        height: '100%',
        backgroundColor: theme.colors.textPrimary,
    },
    stageIndicators: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: theme.spacing.xl,
    },
    stageIndicator: {
        alignItems: 'center',
    },
    stageCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: theme.spacing.xs,
    },
    stageCircleActive: {
        backgroundColor: theme.colors.textPrimary,
    },
    stageCircleCompleted: {
        backgroundColor: theme.colors.success,
    },
    stageLabel: {
        fontSize: theme.typography.fontSize.xs,
        color: theme.colors.textPrimary,
        opacity: 0.8,
    },
    cancelButton: {
        backgroundColor: theme.colors.textPrimary,
        paddingHorizontal: theme.spacing.xl,
        paddingVertical: theme.spacing.lg,
        borderRadius: theme.borderRadius.xl,
        marginBottom: theme.spacing.md,
        ...theme.shadows.xl,
    },
    cancelButtonText: {
        fontSize: theme.typography.fontSize.xl,
        fontWeight: theme.typography.fontWeight.extraBold,
        color: theme.colors.danger,
    },
    warningText: {
        fontSize: theme.typography.fontSize.sm,
        color: theme.colors.textPrimary,
        opacity: 0.8,
        textAlign: 'center',
    },
});

export default EmergencyAlertScreen;
