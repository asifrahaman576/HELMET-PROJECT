module.exports = {
    presets: ['module:@react-native/babel-preset'],
    plugins: [
        [
            'module-resolver',
            {
                root: ['./src'],
                extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
                alias: {
                    '@': './src',
                    '@components': './src/components',
                    '@screens': './src/screens',
                    '@navigation': './src/navigation',
                    '@context': './src/context',
                    '@services': './src/services',
                    '@utils': './src/utils',
                    '@config': './src/config',
                    '@styles': './src/styles',
                    '@types': './src/types',
                },
            },
        ],
    ],
};
