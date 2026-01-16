const openUpload = document.getElementById("openUpload");
const uploadModal = document.getElementById("uploadModal");
const closeModal = document.getElementById("closeModal");

const createBtn = document.getElementById("createBtn");

createBtn.addEventListener("click", () => {
    if (!imageInput.files.length) {
        alert("Please select an image first");
        return;
    }
    alert("Image selected. Click Upload to scan & post.");
});

const uploadBtn = document.getElementById("uploadBtn");

const imageInput = document.getElementById("imageInput");
const hideToggle = document.getElementById("hideToggle");

// OPEN MODAL
openUpload.addEventListener("click", () => {
    uploadModal.style.display = "block";
});

// CLOSE MODAL
closeModal.addEventListener("click", () => {
    uploadModal.style.display = "none";
});

// CREATE BUTTON (PREVIEW CHECK)
createBtn.addEventListener("click", () => {
    if (!imageInput.files.length) {
        alert("Please select an image first");
        return;
    }
    alert("Image selected. Click Upload to post.");
});

// UPLOAD BUTTON (SEND TO FASTAPI)
uploadBtn.addEventListener("click", async () => {
    if (!imageInput.files.length) {
        alert("Select an image first");
        return;
    }

    const formData = new FormData();
    formData.append("file", imageInput.files[0]);
    formData.append("hide", hideToggle.checked);

    const response = await fetch("http://127.0.0.1:8000/upload", {
        method: "POST",
        body: formData
    });

    const blob = await response.blob();
    const imageURL = URL.createObjectURL(blob);

    const post = document.createElement("div");
    post.className = "post-main";
    post.innerHTML = `
        <div class="post-main-image">
            <img src="${imageURL}" style="width:100%;">
        </div>
    `;

    feed.prepend(post);

    uploadModal.style.display = "none";
    imageInput.value = "";
});
// ===============================
// COMMENT MODERATION HANDLER
// ===============================
document.addEventListener("click", async (e) => {

    if (e.target.classList.contains("commentBtn")) {

        const post = e.target.closest(".post-description");

        const input = post.querySelector(".commentInput");
        const status = post.querySelector(".commentStatus");
        const commentsList = post.querySelector(".comments-list");

        const comment = input.value.trim();
        if (!comment) return;

        const formData = new FormData();
        formData.append("comment", comment);

        const res = await fetch("http://127.0.0.1:8000/check_comment", {
            method: "POST",
            body: formData
        });

        const data = await res.json();

        if (data.status === "blocked") {
            status.style.color = "red";
            status.innerText = "❌ Comment blocked (toxic)";
        } 
        else {
            status.style.color = "green";
            status.innerText = `✔ (${data.sentiment})`;

            // ✅ SHOW COMMENT
            const commentDiv = document.createElement("p");
            commentDiv.innerHTML = `<strong>_deepkiran_</strong> ${comment}`;
            commentsList.appendChild(commentDiv);

            input.value = "";
        }
    }
});
