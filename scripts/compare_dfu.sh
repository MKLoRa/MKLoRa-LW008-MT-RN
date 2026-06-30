#!/bin/bash

echo "========================================="
echo "     对比 MTE 和 MT 的 DFU 差异"
echo "========================================="

MTE_PATH="/Users/aa/Desktop/RN/LoRa/MKLoRaWANMTE"
MT_PATH="/Users/aa/Desktop/RN/LoRa/MKLoRaWANMT"

echo ""
echo "1. 对比 DFU 相关文件是否存在"
echo "-----------------------------------------"
echo "MTE DFU 文件:"
find "$MTE_PATH" -name "*dfu*" -o -name "*DFU*" 2>/dev/null | grep -v node_modules | grep -v Pods | grep -v .git | head -20
echo ""
echo "MT DFU 文件:"
find "$MT_PATH" -name "*dfu*" -o -name "*DFU*" 2>/dev/null | grep -v node_modules | grep -v Pods | grep -v .git | head -20

echo ""
echo "2. 对比固件文件 (.zip, .dfu, .bin, .dat)"
echo "-----------------------------------------"
echo "MTE 固件文件:"
find "$MTE_PATH" -type f \( -name "*.zip" -o -name "*.dfu" -o -name "*.bin" -o -name "*.dat" \) 2>/dev/null | grep -v node_modules | grep -v Pods | grep -v .git | grep -v .cxx | grep -v build | grep -v .gradle
echo ""
echo "MT 固件文件:"
find "$MT_PATH" -type f \( -name "*.zip" -o -name "*.dfu" -o -name "*.bin" -o -name "*.dat" \) 2>/dev/null | grep -v node_modules | grep -v Pods | grep -v .git | grep -v .cxx | grep -v build | grep -v .gradle

echo ""
echo "3. 对比 iOS 项目中的 DFU 资源引用"
echo "-----------------------------------------"
echo "MTE Xcode 项目 DFU 引用:"
grep -i "dfu" "$MTE_PATH/ios/MKLoRaWANMTE.xcodeproj/project.pbxproj" 2>/dev/null | grep -i "path\|name" | head -5
echo ""
echo "MT Xcode 项目 DFU 引用:"
grep -i "dfu" "$MT_PATH/ios/MKLoRaWANMT.xcodeproj/project.pbxproj" 2>/dev/null | grep -i "path\|name" | head -5

echo ""
echo "4. 对比 Native 实现"
echo "-----------------------------------------"
echo "MTE Native DFU 实现:"
grep -A 5 "startDFU" "$MTE_PATH/ios/MKLoRaWANMTE/MKMUNative.m" 2>/dev/null | head -10
echo ""
echo "MT Native DFU 实现:"
grep -A 5 "startDFU" "$MT_PATH/ios/MKLoRaWANMT/MKMTNative.m" 2>/dev/null | head -10

echo ""
echo "========================================="
echo "对比完成！"
echo "========================================="
