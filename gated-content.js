// Finsweet CMS Load
window.fsAttributes = window.fsAttributes || [];

window.fsAttributes.push([
  "cmsload",
  (listInstances) => {
    const [listInstance] = listInstances;
    if (listInstance) {
      listInstance.on("renderitems", () => {
        processBadges();
      });
    }
  },
]);

// Finsweet CMS Filter
window.fsAttributes.push([
  "cmsfilter",
  (filterInstances) => {
    const [filterInstance] = filterInstances;
    if (filterInstance?.listInstance) {
      filterInstance.listInstance.on("renderitems", () => {
        processBadges();
      });
    }
  },
]);

// Основний код
const gateHierarchy = {
  "free-content": 0,
  "free-plan": 0,
  "insider-monthly": 1,
  "insider-annual": 2,
  "all-access": 3,
};

const planToLevel = {
  "free-plan": 0,
  "insider-monthly": 1,
  "insider-annual": 2,
  "all-access": 3,
};

const gateLabels = {
  "free-content": "Free",
  "free-plan": "Free",
  "insider-annual": "Exclusive",
  "insider-monthly": "Exclusive",
  "all-access": "Exclusive",
};

const gateDescriptions = {
  "insider-monthly": "Available to paid members only.",
  "insider-annual": "Available to Insider Annual tier and higher.",
  "all-access": "Available to All Access only.",
};

function normalizeGate(gate) {
  return gate.toLowerCase().trim().replace(/\s+/g, "-");
}

let userLevel = 0;

async function initMemberstack() {
  try {
    const member = await window.$memberstackDom?.getCurrentMember();
    if (member?.data) {
      console.log("planConnections:", member.data.planConnections);
      const planId = member.data.planConnections?.[0]?.planId;
      const planSlug = Object.keys(planToLevel).find((slug) =>
        planId?.includes(slug),
      );
      userLevel = planToLevel[planSlug] ?? 0;
    }
  } catch (e) {}

  processBadges();
}

function processBadges() {
  document
    .querySelectorAll("a[data-gate]:not([data-processed])")
    .forEach((link) => {
      const gate = normalizeGate(link.dataset.gate);
      const requiredLevel = gateHierarchy[gate] ?? 0;
      const hasAccess = userLevel >= requiredLevel;

      let element = link;

      // Заміна <a> на <div> якщо немає доступу
      if (!hasAccess) {
        const div = document.createElement("div");
        Array.from(link.attributes).forEach((attr) => {
          div.setAttribute(attr.name, attr.value);
        });
        div.innerHTML = link.innerHTML;
        link.replaceWith(div);
        element = div;
      }

      const badge = element.querySelector(".item-plan_badge");
      const lockIcon = element.querySelector(".item-plan_icon");
      const badgeText = element.querySelector(".item-plan_text");

      badge?.classList.add(`badge--${gate}`);

      if (lockIcon) {
        lockIcon.style.display = hasAccess ? "none" : "block";
      }

      // Зміна тексту
      if (badgeText && gateLabels[gate]) {
        badgeText.textContent = gateLabels[gate];
      }

      element.classList.add(hasAccess ? "is-unlocked" : "is-locked");

      // Показ тултіпу для locked елементів
      if (!hasAccess) {
        const tooltip = element.querySelector(".item-plan_tooltip");
        const tooltipSpan = tooltip?.querySelector("span.is--link");

        // Заміна span.is--link на <a href="/pricing">
        if (tooltipSpan) {
          const anchor = document.createElement("a");
          anchor.href = "/pricing";
          Array.from(tooltipSpan.attributes).forEach((attr) => {
            anchor.setAttribute(attr.name, attr.value);
          });
          anchor.innerHTML = tooltipSpan.innerHTML;
          tooltipSpan.replaceWith(anchor);
        }

        // Опис в тултіпі
        const planDescription = tooltip?.querySelector(".plan-description");
        if (planDescription && gateDescriptions[gate]) {
          planDescription.textContent = gateDescriptions[gate];
        }

        const showTooltip = () => {
          if (tooltip) {
            tooltip.style.opacity = "1";
            tooltip.style.pointerEvents = "auto";
          }
        };

        const hideTooltip = () => {
          if (tooltip) {
            tooltip.style.opacity = "0";
            tooltip.style.pointerEvents = "none";
          }
        };

        const supportsHover = window.matchMedia("(hover: hover)").matches;

        if (supportsHover) {
          element.addEventListener("mouseenter", showTooltip);
          element.addEventListener("mouseleave", hideTooltip);
        }

        element.addEventListener("click", (e) => {
          if (e.target.closest(".item-plan_tooltip")) return;
          if (!supportsHover) {
            const isVisible = tooltip?.style.opacity === "1";
            isVisible ? hideTooltip() : showTooltip();
          }
        });
      }

      element.setAttribute("data-processed", "true");
    });
}

// Закриття тултіпів при кліку за межами (для touch пристроїв)
document.addEventListener("click", (e) => {
  if (!window.matchMedia("(hover: hover)").matches) {
    const clickedElement = e.target.closest("[data-gate]");
    document.querySelectorAll(".item-plan_tooltip").forEach((tooltip) => {
      const parentElement = tooltip.closest("[data-gate]");
      if (parentElement !== clickedElement) {
        tooltip.style.opacity = "0";
        tooltip.style.pointerEvents = "none";
      }
    });
  }
});

document.addEventListener("DOMContentLoaded", initMemberstack);
