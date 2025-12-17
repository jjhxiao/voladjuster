(async function () {
  const siteInput = document.getElementById("site");
  const slider = document.getElementById("gain");
  const valueLabel = document.getElementById("value");
  const saveButton = document.getElementById("saveButton");
  const statusSpan = document.getElementById("status");
  
  // set a default value in the input field when the page loads
  siteInput.value = "*";

  // 1. core functions
  
  // function to load settings for the typed hostname and update UI
  async function loadSettings() {
    const hostname = siteInput.value.trim();
    
    // reset status message
    statusSpan.textContent = '';
    
    // if no hostname, reset UI to default and exit
    if (!hostname) {
        slider.value = 1;
        valueLabel.textContent = 1;
        return;
    }

    const data = await browser.storage.local.get(hostname);
    const gain = data[hostname]?.gain ?? 1;
    
    slider.value = gain;
    valueLabel.textContent = gain;
  }

  // function to update the label as the slider is dragged
  function updateSliderDisplay() {
    valueLabel.textContent = Number(slider.value);
    statusSpan.textContent = ''; // clear status when changes start
  }

  // function to save settings (triggered by button click)
  async function saveSettings() {
    const hostname = siteInput.value.trim();
    if (!hostname) {
        statusSpan.textContent = 'Error: Please enter a site.';
        statusSpan.style.color = 'red';
        return;
    }

    const gain = Number(slider.value);

    await browser.storage.local.set({
      [hostname]: { gain }
    });
    
    // display confirmation
    statusSpan.style.color = 'green';
    statusSpan.textContent = 'Saved!';
    setTimeout(() => statusSpan.textContent = '', 2000); // clear after 2 seconds
  }

  // 2. event listeners

  // initialize UI on page load
  await loadSettings(); 

  // load settings when the user changes the hostname
  siteInput.addEventListener("input", loadSettings); 
  
  // update the display *only* when the slider moves
  slider.addEventListener("input", updateSliderDisplay);
  
  // 4 save when the button is clicked
  saveButton.addEventListener("click", saveSettings);
})();