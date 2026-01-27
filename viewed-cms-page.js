// ============================================
// Viewed Content Tracking System
// ============================================

let cachedViewedIds = [];

// --- Hash function (two 32-bit hashes combined for 10 chars) ---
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

// --- Memberstack API functions ---
async function getViewedContent() {
  const member = await window.$memberstackDom?.getCurrentMember();
  if (!member?.data) return [];

  const json = await window.$memberstackDom.getMemberJSON();
  return json?.data?.viewedContent || [];
}

async function markAsViewed(contentId) {
  const member = await window.$memberstackDom?.getCurrentMember();
  if (!member?.data) return;

  const json = await window.$memberstackDom.getMemberJSON();
  const currentData = json?.data || {};
  const viewed = currentData.viewedContent || [];

  if (!viewed.includes(contentId)) {
    viewed.push(contentId);
    while (viewed.length > 50000) {
      viewed.shift();
    }
    await window.$memberstackDom.updateMemberJSON({
      json: { ...currentData, viewedContent: viewed },
    });
  }
}

// --- Mark current page as viewed ---
async function markCurrentPageViewed() {
  const pageType = document.body.dataset.pageType;
  const pageName = document.body.dataset.pageName;

  if (pageType && pageName) {
    const contentId = generateContentId(pageType, pageName);
    await markAsViewed(contentId);
  }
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

// --- Refresh markers (for dynamic content) ---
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
  await markCurrentPageViewed();
  displayViewedMarkers(cachedViewedIds);
}

document.addEventListener("DOMContentLoaded", initViewed);
