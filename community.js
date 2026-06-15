(() => {
  const config = window.MILK_FROG_SUPABASE || {};
  const configured = /^https:\/\//.test(config.url) && config.anonKey;
  const status = document.querySelector("#communityStatus");
  const gallery = document.querySelector("#communityGallery");
  const uploadDialog = document.querySelector("#uploadDialog");
  const uploadBtn = document.querySelector("#openUpload");
  const uploadForm = document.querySelector("#uploadForm");
  const uploadMessage = document.querySelector("#uploadMessage");
  const preview = document.querySelector("#uploadPreview");
  let client = null;

  document.querySelectorAll("[data-close]").forEach((button) => {
    button.onclick = () => document.querySelector(`#${button.dataset.close}`).close();
  });
  uploadBtn.onclick = () => uploadDialog.showModal();

  function message(el, text, error = false) {
    el.textContent = text;
    el.classList.toggle("error", error);
  }
  function escapeHtml(text = "") {
    const node = document.createElement("div");
    node.textContent = text;
    return node.innerHTML;
  }
  async function loadDiscoveries() {
    const { data, error } = await client.from("discoveries").select("*").eq("approved", true).order("created_at", { ascending: false });
    if (error) return message(status, `图鉴连接失败：${error.message}`, true);
    status.textContent = `${data.length} 个公开发现 · 实时更新`;
    if (!data.length) return;
    gallery.innerHTML = data.map((item) => `
      <figure data-community-id="${item.id}">
        <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}">
        <figcaption><div><b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.description || "由社区发现")}</small></div><button class="like">♡ <span>${item.likes || 0}</span></button></figcaption>
      </figure>`).join("");
    gallery.querySelectorAll("img").forEach((img) => img.onclick = () => {
      document.querySelector("#lightbox").classList.add("open");
      document.querySelector("#lightbox img").src = img.src;
    });
  }

  uploadForm.image.onchange = () => {
    const file = uploadForm.image.files[0];
    if (file) { preview.src = URL.createObjectURL(file); preview.classList.add("show"); }
  };
  uploadForm.onsubmit = async (event) => {
    event.preventDefault();
    if (!configured) return message(uploadMessage, "管理员尚未连接公共图鉴后端。", true);
    const form = new FormData(uploadForm);
    const file = form.get("image");
    if (file.size > 5 * 1024 * 1024) return message(uploadMessage, "图片不能超过 5MB。", true);
    message(uploadMessage, "正在把新形态送往云端……");
    const path = `public/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "")}`;
    const uploaded = await client.storage.from("discoveries").upload(path, file, { contentType: file.type });
    if (uploaded.error) return message(uploadMessage, uploaded.error.message, true);
    const imageUrl = client.storage.from("discoveries").getPublicUrl(path).data.publicUrl;
    const saved = await client.from("discoveries").insert({ name: form.get("name"), description: form.get("description"), image_url: imageUrl, storage_path: path, approved: true });
    if (saved.error) return message(uploadMessage, saved.error.message, true);
    message(uploadMessage, "投稿成功！这只新形态已经出现在公共图鉴中。");
    uploadForm.reset();
    preview.classList.remove("show");
    await loadDiscoveries();
  };

  if (!configured || !window.supabase) {
    status.textContent = "公共图鉴等待管理员连接";
    status.parentElement.classList.add("offline");
    return;
  }
  client = window.supabase.createClient(config.url, config.anonKey);
  loadDiscoveries();
})();
