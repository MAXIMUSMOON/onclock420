package com.onclock420.android.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.onclock420.android.data.Fence
import com.onclock420.android.data.GpsFix
import com.onclock420.android.data.GpsStatus
import com.onclock420.android.logic.Geo
import kotlin.math.cos
import kotlin.math.min

@Composable
fun FenceMap(fence: Fence, gps: GpsFix) {
    Column(Modifier.padding(top = 12.dp)) {
        Canvas(
            Modifier
                .fillMaxWidth()
                .height(240.dp)
                .border(2.dp, Palette.border, RoundedCornerShape(12.dp)),
        ) {
            val cx = size.width / 2f
            val cy = size.height / 2f
            val radiusPx = min(size.width, size.height) * 0.28f
            drawCircle(Palette.cyan.copy(alpha = 0.22f), radiusPx, Offset(cx, cy))
            drawCircle(Palette.cyan, radiusPx, Offset(cx, cy), style = Stroke(width = 4f))
            drawCircle(Palette.fg, 8f, Offset(cx, cy))
            if (gps.status == GpsStatus.watching && gps.lat != null && gps.lng != null) {
                val metersPerPx = (fence.radiusM / radiusPx).coerceAtLeast(0.2)
                val dLat = (gps.lat - fence.lat) * 111_320.0
                val dLng = (gps.lng - fence.lng) * 111_320.0 * cos(Math.toRadians(fence.lat))
                val x = cx + (dLng / metersPerPx).toFloat()
                val y = cy - (dLat / metersPerPx).toFloat()
                drawCircle(Palette.orange, 10f, Offset(x, y))
            }
        }
        val caption = when {
            gps.status != GpsStatus.watching || gps.distanceM == null ->
                "Circle radius ${Geo.formatDistance(fence.radiusM)}. Your dot appears once location has a fix."
            else -> {
                val distance = gps.distanceM
                val place = if (distance <= fence.radiusM) {
                    "${Geo.formatDistance(fence.radiusM - distance)} inside the circle"
                } else {
                    "${Geo.formatDistance(distance - fence.radiusM)} past the edge"
                }
                if (gps.accuracy != null) "$place · fix ± ${Geo.formatDistance(gps.accuracy)}" else place
            }
        }
        Text(caption, color = Palette.muted, fontSize = 14.sp, modifier = Modifier.padding(top = 8.dp))
    }
}
