// ============================================
// Viewed Content Display (read-only)
// For listing pages - shows checkmarks only
// ============================================

let cachedViewedIds = [];

// --- Hash function (must match home.js) ---
function generateContentId(type, name) {
  let hash1 = 0;
  let hash2 = 5381;
  for (let i = 0; i < name.length; i++) {
    const char = name.charCodeAt(i);
    hash1 = (hash1 << 5) - hash1 + char;
    hash1 |= 0;
    hash2 = (hash2 << 5) + hash2 + char;
    hash2 |= 0;
  }
  const part1 = Math.abs(hash1).toString(36).padStart(6, "0").slice(0, 5);
  const part2 = Math.abs(hash2).toString(36).padStart(6, "0").slice(0, 5);
  return type + part1 + part2;
}

// --- Get viewed content from Memberstack ---
async function getViewedContent() {
  const member = await window.$memberstackDom?.getCurrentMember();
  if (!member?.data) return [];

  const json = await window.$memberstackDom.getMemberJSON();
  return json?.data?.viewedContent || [];
}

// --- Display checkmarks on cards ---
function displayViewedMarkers(viewedIds) {
  document.querySelectorAll("[data-type][data-name]").forEach((card) => {
    const type = card.dataset.type;
    const name = card.dataset.name;
    const contentId = generateContentId(type, name);

    if (viewedIds.includes(contentId)) {
      const checkIcon = card.querySelector(".item-check-icon");
      const lockIcon = card.querySelector(".item-plan_icon");

      if (checkIcon) checkIcon.style.display = "flex";
      if (lockIcon) lockIcon.style.display = "none";
    }
  });
}

// --- Refresh markers ---
function refreshViewedMarkers() {
  displayViewedMarkers(cachedViewedIds);
}

// --- Finsweet CMS integration ---
window.fsAttributes = window.fsAttributes || [];

// CMS Load
window.fsAttributes.push([
  "cmsload",
  (listInstances) => {
    const [listInstance] = listInstances;
    if (listInstance) {
      listInstance.on("renderitems", () => {
        refreshViewedMarkers();
      });
    }
  },
]);

// CMS Filter
window.fsAttributes.push([
  "cmsfilter",
  (filterInstances) => {
    const [filterInstance] = filterInstances;
    if (filterInstance?.listInstance) {
      filterInstance.listInstance.on("renderitems", () => {
        refreshViewedMarkers();
      });
    }
  },
]);

// --- Initialization ---
async function initViewed() {
  cachedViewedIds = await getViewedContent();
  displayViewedMarkers(cachedViewedIds);
}

document.addEventListener("DOMContentLoaded", initViewed);
