document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");
    window.setTimeout(() => messageDiv.classList.add("hidden"), 5000);
  }

  // Fetch and render the latest activity data from the API.
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      if (!response.ok) throw new Error("Unable to load activities");
      const activities = await response.json();

      activitiesList.replaceChildren();
      // Keep the placeholder, but rebuild the activity options without duplicates.
      activitySelect.querySelectorAll("option:not(:first-child)").forEach((option) => option.remove());

      Object.entries(activities).forEach(([name, details]) => {
        const card = document.createElement("article");
        card.className = "activity-card";

        const heading = document.createElement("h4");
        heading.textContent = name;
        const description = document.createElement("p");
        description.textContent = details.description;
        const schedule = document.createElement("p");
        schedule.innerHTML = "<strong>Schedule:</strong> ";
        schedule.append(document.createTextNode(details.schedule));
        const availability = document.createElement("p");
        availability.innerHTML = "<strong>Availability:</strong> ";
        availability.append(document.createTextNode(
          `${details.max_participants - details.participants.length} spots left`
        ));

        const participantsHeading = document.createElement("h5");
        participantsHeading.className = "participants-heading";
        participantsHeading.textContent = `Participants (${details.participants.length})`;
        const participantsList = document.createElement("ul");
        participantsList.className = "participants-list";

        details.participants.forEach((email) => {
          const item = document.createElement("li");
          const participant = document.createElement("span");
          participant.textContent = email;
          const removeButton = document.createElement("button");
          removeButton.type = "button";
          removeButton.className = "unregister-button";
          removeButton.dataset.activity = name;
          removeButton.dataset.email = email;
          removeButton.setAttribute("aria-label", `Unregister ${email} from ${name}`);
          removeButton.title = "Unregister participant";
          removeButton.textContent = "×";
          item.append(participant, removeButton);
          participantsList.append(item);
        });

        card.append(heading, description, schedule, availability,
          participantsHeading, participantsList);
        activitiesList.append(card);

        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.append(option);
      });
    } catch (error) {
      activitiesList.textContent = "Failed to load activities. Please try again later.";
      console.error("Error fetching activities:", error);
    }
  }

  // Event delegation keeps unregister controls working after every refresh.
  activitiesList.addEventListener("click", async (event) => {
    const button = event.target.closest(".unregister-button");
    if (!button) return;

    button.disabled = true;
    try {
      const query = new URLSearchParams({ email: button.dataset.email });
      const response = await fetch(
        `/activities/${encodeURIComponent(button.dataset.activity)}/participants?${query}`,
        { method: "DELETE" }
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Unable to unregister participant");
      showMessage(result.message, "success");
      await fetchActivities();
    } catch (error) {
      showMessage(error.message, "error");
      button.disabled = false;
    }
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.getElementById("email").value.trim();
    const activity = activitySelect.value;

    try {
      const query = new URLSearchParams({ email });
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?${query}`,
        { method: "POST" }
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "An error occurred");

      showMessage(result.message, "success");
      signupForm.reset();
      await fetchActivities();
    } catch (error) {
      showMessage(error.message || "Failed to sign up. Please try again.", "error");
    }
  });

  fetchActivities();
});
