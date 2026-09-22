import { useDimensions } from '@react-native-community/hooks';
import React from 'react';
import { View } from 'react-native';
import { Button } from 'react-native-paper';
import RenderHtml from 'react-native-render-html';
import theme from '../../config/theme';


export default function AHAContent({ item, handleNext }) {
    const { window: { width } } = useDimensions()
    return <View style={{ flex: 1, justifyContent: "space-around", alignItems: "center" }}>
        <RenderHtml source={item.content.source} contentWidth={width - 20} />
        <Button
            onPress={handleNext}
            mode="contained" color={theme.colors.primary} style={{ width: width / 2, marginVertical: 20 }}>{item.content.button_label}</Button>
    </View>
}