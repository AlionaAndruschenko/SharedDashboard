(function () {
    console.log("draw.js loaded"); 

    const connection = new signalR.HubConnectionBuilder()
        .withUrl("/drawHub")
        .withAutomaticReconnect()
        .build();

    const canvas = document.getElementById("board");
    const ctx = canvas.getContext("2d");
    const colorPicker = document.getElementById("colorPicker");
    const sizeSelect = document.getElementById("sizeSelect");
    const clearBtn = document.getElementById("clearBtn");
    const drawModeBtn = document.getElementById("drawModeBtn");
    const textModeBtn = document.getElementById("textModeBtn");
    const textInput = document.getElementById("textInput");

    let drawing = false;
    let mode = "draw";
    let last = null;

    function setPixel(x, y, color, size) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawLine(x1, y1, x2, y2, color, size) {
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }

    function drawText(x, y, text, color, size) {
        ctx.fillStyle = color;
        let fontSize = size * 5;
        ctx.font = `${fontSize}px Arial`;
        let textWidth = ctx.measureText(text).width;
        if (x + textWidth > canvas.width) {
            fontSize *= (canvas.width - x) / textWidth;
            ctx.font = `${fontSize}px Arial`;
        }
        ctx.fillText(text, x, y);
    }

    function getPos(e) {
        if (e.touches && e.touches.length > 0) {
            const rect = canvas.getBoundingClientRect();
            return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
        }
        return { x: e.offsetX, y: e.offsetY };
    }

    drawModeBtn.onclick = () => {
        mode = "draw";
        drawModeBtn.style.background = "#ccc";
        textModeBtn.style.background = "";
    };

    textModeBtn.onclick = () => {
        mode = "text";
        textModeBtn.style.background = "#ccc";
        drawModeBtn.style.background = "";
    };

    canvas.addEventListener("pointerdown", (e) => {
        const pos = getPos(e);

        if (mode === "draw") {
            drawing = true;
            last = pos;
            setPixel(last.x, last.y, colorPicker.value, parseInt(sizeSelect.value));
            connection.invoke("SendDrawData", last.x, last.y, colorPicker.value, parseInt(sizeSelect.value), "dot").catch(console.error);

        } else if (mode === "text") {
            textInput.style.left = pos.x + "px";
            textInput.style.top = pos.y + "px";
            textInput.value = "";
            textInput.style.display = "block";
            textInput.focus();

           
            let offsetX, offsetY;
            textInput.onmousedown = function (ev) {
                offsetX = ev.clientX - textInput.offsetLeft;
                offsetY = ev.clientY - textInput.offsetTop;
                document.onmousemove = function (e) {
                    textInput.style.left = (e.clientX - offsetX) + "px";
                    textInput.style.top = (e.clientY - offsetY) + "px";
                };
                document.onmouseup = function () {
                    document.onmousemove = null;
                    document.onmouseup = null;
                };
            };

            textInput.onkeydown = function (event) {
                if (event.key === "Enter") {
                    const text = textInput.value;
                    if (text) {
                        const finalPos = {
                            x: parseInt(textInput.style.left),
                            y: parseInt(textInput.style.top) + parseInt(sizeSelect.value) * 5
                        };
                        drawText(finalPos.x, finalPos.y, text, colorPicker.value, parseInt(sizeSelect.value));
                        connection.invoke("SendDrawData", finalPos.x, finalPos.y, colorPicker.value, parseInt(sizeSelect.value), "text:" + text).catch(console.error);
                    }
                    textInput.style.display = "none";
                } else if (event.key === "Escape") {
                    textInput.style.display = "none";
                }
            };
        }
    });

    canvas.addEventListener("pointerup", () => { drawing = false; last = null; });
    canvas.addEventListener("pointermove", (e) => {
        if (mode !== "draw" || !drawing) return;
        const pos = getPos(e);
        drawLine(last.x, last.y, pos.x, pos.y, colorPicker.value, parseInt(sizeSelect.value));
        connection.invoke("SendDrawData", pos.x, pos.y, colorPicker.value, parseInt(sizeSelect.value), "line").catch(console.error);
        last = pos;
    });

    clearBtn.addEventListener("click", () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        connection.invoke("ClearBoard").catch(console.error);
    });

    connection.on("ReceiveDrawData", (x, y, color, size, type) => {
        if (type === "dot") setPixel(x, y, color, size);
        else if (type === "line") drawLine(x, y, x, y, color, size);
        else if (type.startsWith("text:")) {
            const text = type.substring(5);
            drawText(x, y, text, color, size);
        }
    });

    connection.on("ClearBoard", () => ctx.clearRect(0, 0, canvas.width, canvas.height));

    connection.start().catch(console.error);
})();
