$(document).ready(function () {
  const fields = ["fullName", "usn", "email", "phone", "department", "year", "event", "attendance"];

  function showError(id, message) {
    $("#" + id + "Error").text(message);
    $("#" + id).toggleClass("invalid", Boolean(message));
  }

  function validateForm() {
    let valid = true;
    const name = $("#fullName").val().trim();
    const usn = $("#usn").val().trim();
    const email = $("#email").val().trim();
    const phone = $("#phone").val().trim();

    fields.forEach(id => showError(id, ""));
    $("#declarationError").text("");

    if (name.length < 3) { showError("fullName", "Enter a name with at least 3 characters."); valid = false; }
    if (usn.length < 5) { showError("usn", "Enter a valid student ID / USN."); valid = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showError("email", "Enter a valid email address."); valid = false; }
    if (!/^[6-9]\d{9}$/.test(phone)) { showError("phone", "Enter a valid 10-digit mobile number."); valid = false; }

    ["department", "year", "event", "attendance"].forEach(id => {
      if (!$("#" + id).val()) { showError(id, "Please select an option."); valid = false; }
    });

    if (!$("#declaration").is(":checked")) {
      $("#declarationError").text("Please accept the declaration before submitting.");
      valid = false;
    }
    return valid;
  }

  function esc(v) { return $("<div>").text(v == null ? "" : v).html(); }

  function showSuccess(d) {
    const html = `
      <div class="status-icon">✓</div>
      <p class="section-kicker">CAMPUSCONNECT / CONFIRMATION</p>
      <h1>You're registered!</h1>
      <p>Thank you, ${esc(d.fullName)}. Your registration has been received successfully.</p>
      <p>Your reference number is <span class="ref">${esc(d.reference)}</span></p>
      <div class="details">
        <div class="detail"><span>Student ID</span><strong>${esc(d.usn)}</strong></div>
        <div class="detail"><span>Event</span><strong>${esc(d.event)}</strong></div>
        <div class="detail"><span>Department</span><strong>${esc(d.department)}</strong></div>
        <div class="detail"><span>Participation</span><strong>${esc(d.attendance)}</strong></div>
        <div class="detail"><span>Email</span><strong>${esc(d.email)}</strong></div>
      </div>
      <p class="muted">Keep your reference number for future communication.</p>
      <a class="back" id="backBtn">Register another student</a>`;
    $(".form-card").hide();
    $("#result").html(html).show();
    $("html, body").animate({ scrollTop: $("#result").offset().top - 90 }, 300);
    $("#backBtn").on("click", function () {
      $("#result").hide().empty();
      $("#registrationForm")[0].reset();
      $("#charCount").text("0");
      $(".form-card").show();
      $("html, body").animate({ scrollTop: 0 }, 200);
    });
  }

  $("#registrationForm").on("submit", function (event) {
    event.preventDefault();
    if (!validateForm()) {
      const firstError = $(".error").filter(function () { return $(this).text().trim() !== ""; }).first();
      if (firstError.length) $("html, body").animate({ scrollTop: firstError.offset().top - 120 }, 250);
      return;
    }

    const $btn = $(".btn-submit");
    const original = $btn.html();
    $btn.prop("disabled", true).text("Submitting...");
    $("#submitError").hide();

    $.ajax({
      url: "api/submit.php",
      type: "POST",
      data: $(this).serialize(),
      dataType: "json",
      success: function (res) {
        if (res.success) showSuccess(res.data);
        else $("#submitError").text(res.message || "Submission failed. Please try again.").show();
      },
      error: function (xhr) {
        const r = xhr.responseJSON;
        const msg = r && r.errors ? r.errors.join(" ") : (r && r.message) || "Server error. Please try again later.";
        $("#submitError").text(msg).show();
      },
      complete: function () { $btn.prop("disabled", false).html(original); }
    });
  });

  fields.forEach(id => $("#" + id).on("input change", function () {
    if ($(this).val().trim()) showError(id, "");
  }));
  $("#declaration").on("change", function () { $("#declarationError").text(""); });

  $("#comments").on("input", function () {
    $("#charCount").text($(this).val().length);
  });

  $("#registrationForm").on("reset", function () {
    setTimeout(function () {
      fields.forEach(id => showError(id, ""));
      $("#declarationError").text("");
      $("#charCount").text("0");
    }, 0);
  });
});
