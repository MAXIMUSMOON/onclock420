package com.onclock420.android.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.onclock420.android.logic.Formatters

object Palette {
    val bg = Color(0xFF282A36)
    val surface = Color(0xFF44475A)
    val fg = Color(0xFFF8F8F2)
    val muted = Color(0xFF6272A4)
    val border = Color(0xFF8B93B8)
    val purple = Color(0xFFBD93F9)
    val pink = Color(0xFFFF79C6)
    val cyan = Color(0xFF8BE9FD)
    val green = Color(0xFF50FA7B)
    val orange = Color(0xFFFFB86C)
    val red = Color(0xFFFF5555)
    val ink = Color(0xFF282A36)
}

enum class ButtonKind { Primary, Secondary, Ghost, Danger }

@Composable
fun AppButton(
    title: String,
    kind: ButtonKind = ButtonKind.Primary,
    disabled: Boolean = false,
    onClick: () -> Unit,
) {
    val foreground = when (kind) {
        ButtonKind.Primary -> Palette.ink
        ButtonKind.Danger -> Palette.red
        else -> Palette.fg
    }
    val background = if (kind == ButtonKind.Primary) Palette.cyan else Color.Transparent
    val border = if (kind == ButtonKind.Danger) Palette.red else Palette.border
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(56.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(background)
            .border(if (kind == ButtonKind.Primary) 0.dp else 2.dp, border, RoundedCornerShape(12.dp))
            .clickable(enabled = !disabled, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Text(title, color = foreground, fontSize = 16.sp, fontWeight = FontWeight.Medium)
    }
}

@Composable
fun Panel(content: @Composable ColumnScope.() -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(Palette.surface)
            .border(2.dp, Palette.border, RoundedCornerShape(16.dp))
            .padding(20.dp),
        content = content,
    )
}

@Composable
fun FieldLabel(text: String) {
    Text(text, color = Palette.muted, fontSize = 14.sp, modifier = Modifier.fillMaxWidth().padding(top = 12.dp, bottom = 6.dp))
}

@Composable
fun AppField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String = "",
    decimal: Boolean = false,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        placeholder = { Text(placeholder, color = Palette.muted) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = if (decimal) KeyboardType.Decimal else KeyboardType.Text),
        colors = OutlinedTextFieldDefaults.colors(
            focusedTextColor = Palette.fg,
            unfocusedTextColor = Palette.fg,
            focusedBorderColor = Palette.border,
            unfocusedBorderColor = Palette.border,
            cursorColor = Palette.cyan,
            focusedContainerColor = Palette.bg,
            unfocusedContainerColor = Palette.bg,
        ),
        modifier = Modifier.fillMaxWidth(),
    )
}

@Composable
fun MoneyPair(gross: Double, net: Double) {
    Row(verticalAlignment = Alignment.Bottom, modifier = Modifier.fillMaxWidth()) {
        Text(
            Formatters.money(gross),
            color = Palette.green,
            fontSize = 36.sp,
            fontWeight = FontWeight.SemiBold,
            fontFamily = FontFamily.Serif,
        )
        Spacer(Modifier.weight(1f))
        Column(horizontalAlignment = Alignment.End) {
            Text(Formatters.money(net), color = Palette.fg, fontSize = 14.sp)
            Text("after tax", color = Palette.muted, fontSize = 14.sp)
        }
    }
}

@Composable
fun PayLine(label: String, value: String, hint: String? = null) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(label, color = Palette.fg)
            if (hint != null) Text(hint, color = Palette.muted, fontSize = 14.sp)
        }
        Text(value, color = Palette.fg)
    }
}

@Composable
fun Title(text: String, size: Int = 36) {
    Text(
        text,
        color = Palette.fg,
        fontSize = size.sp,
        fontWeight = FontWeight.SemiBold,
        fontFamily = FontFamily.Serif,
    )
}
