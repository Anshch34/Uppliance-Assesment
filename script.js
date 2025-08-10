document.addEventListener('DOMContentLoaded', () => {
    // --- STATE MANAGEMENT ---
    // A single object to hold the entire state of the application.
    let state = {
        currentView: 'myforms', // Can be 'myforms', 'create', or 'preview'
        forms: [], // Array of all saved form schemas
        currentFormId: null, // ID of the form being created or edited
    };

    // --- DOM ELEMENT REFERENCES ---
    const views = {
        create: document.getElementById('create-view'),
        myforms: document.getElementById('my-forms-view'),
        preview: document.getElementById('preview-view'),
    };
    const navButtons = {
        create: document.getElementById('nav-create-btn'),
        myforms: document.getElementById('nav-my-forms-btn'),
    };
    const formBuilderFieldsContainer = document.getElementById('form-builder-fields');
    const addFieldButtonsContainer = document.getElementById('add-field-buttons');
    const formsListContainer = document.getElementById('forms-list');
    const formNameInput = document.getElementById('form-name-input');
    const saveBtn = document.getElementById('save-btn');
    const previewBtn = document.getElementById('preview-btn');
    const previewContainer = document.getElementById('preview-view');
    
    // Modal elements for saving form name
    const saveModal = document.getElementById('save-modal');
    const modalFormNameInput = document.getElementById('modal-form-name-input');
    const modalSaveBtn = document.getElementById('modal-save-btn');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');


    // --- UTILITY FUNCTIONS ---
    // Generates a simple unique ID.
    const generateId = () => `id_${Math.random().toString(36).substr(2, 9)}`;

    // --- ROUTING/VIEW MANAGEMENT ---
    // Hides all views and shows the one specified by viewName.
    const navigateTo = (viewName) => {
        state.currentView = viewName;
        Object.values(views).forEach(view => view.classList.remove('active'));
        if (views[viewName]) {
            views[viewName].classList.add('active');
        }
        render(); // Trigger a re-render based on the new view.
    };

    // --- LOCALSTORAGE INTERACTION ---
    const saveFormsToStorage = () => {
        localStorage.setItem('dynamic-forms', JSON.stringify(state.forms));
    };

    const loadFormsFromStorage = () => {
        const storedForms = localStorage.getItem('dynamic-forms');
        state.forms = storedForms ? JSON.parse(storedForms) : [];
    };

    // --- STATE MUTATION & LOGIC ---
    // Helper to get the form currently being edited.
    const getCurrentForm = () => state.forms.find(f => f.id === state.currentFormId);

    // Creates a new blank form, adds it to the state, and navigates to the create view.
    const createNewForm = () => {
        const newForm = {
            id: generateId(),
            name: 'Untitled Form',
            createdAt: new Date().toISOString(),
            fields: [],
        };
        state.forms.push(newForm);
        state.currentFormId = newForm.id;
        saveFormsToStorage();
        navigateTo('create');
    };
    
    // Adds a new field of a given type to the current form.
    const addField = (type) => {
        const form = getCurrentForm();
        if (form) {
            form.fields.push({
                id: generateId(),
                type,
                label: `New ${type} field`,
                required: false,
                validations: [],
                isDerived: false,
            });
            saveFormsToStorage();
            renderCreateView();
        }
    };

    // Updates a specific property of a field.
    const updateField = (fieldId, updates) => {
        const form = getCurrentForm();
        const field = form?.fields.find(f => f.id === fieldId);
        if (field) {
            Object.assign(field, updates);
            saveFormsToStorage();
            renderCreateView();
        }
    };
    
    // Deletes a field from the current form.
    const deleteField = (fieldId) => {
        const form = getCurrentForm();
        if(form) {
            form.fields = form.fields.filter(f => f.id !== fieldId);
            saveFormsToStorage();
            renderCreateView();
        }
    };
    
    // Moves a field up or down in the order.
    const moveField = (fieldId, direction) => {
        const form = getCurrentForm();
        if (!form) return;
        const index = form.fields.findIndex(f => f.id === fieldId);
        
        if (direction === 'up' && index > 0) {
            [form.fields[index], form.fields[index - 1]] = [form.fields[index - 1], form.fields[index]];
        } else if (direction === 'down' && index < form.fields.length - 1) {
            [form.fields[index], form.fields[index + 1]] = [form.fields[index + 1], form.fields[index]];
        }
        saveFormsToStorage();
        renderCreateView();
    };

    // --- RENDER FUNCTIONS ---
    // Main render function that calls the appropriate view renderer.
    const render = () => {
        switch (state.currentView) {
            case 'myforms':
                renderMyFormsView();
                break;
            case 'create':
                renderCreateView();
                break;
            case 'preview':
                renderPreviewView();
                break;
        }
    };

    // Renders the list of saved forms on the "My Forms" page.
    const renderMyFormsView = () => {
        formsListContainer.innerHTML = '';
        if (state.forms.length === 0) {
            formsListContainer.innerHTML = '<p>No forms saved yet. Go to "Create Form" to get started!</p>';
            return;
        }
        // Sort forms by creation date, newest first
        const sortedForms = [...state.forms].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        sortedForms.forEach(form => {
            const formItem = document.createElement('div');
            formItem.className = 'form-item';
            formItem.innerHTML = `
                <div class="form-item-info">
                    <h3>${form.name || 'Untitled Form'}</h3>
                    <p>Created: ${new Date(form.createdAt).toLocaleString()}</p>
                </div>
                <div class="form-item-actions">
                    <button class="secondary preview-form-btn" data-id="${form.id}">Preview</button>
                    <button class="edit-form-btn" data-id="${form.id}">Edit</button>
                    <button class="danger delete-form-btn" data-id="${form.id}">Delete</button>
                </div>
            `;
            formsListContainer.appendChild(formItem);
        });
    };

    // Renders the form builder UI for the current form. This is the most complex render function.
    const renderCreateView = () => {
        const form = getCurrentForm();
        if (!form) {
            navigateTo('myforms');
            return;
        }
        formNameInput.value = form.name;
        formBuilderFieldsContainer.innerHTML = '';
        form.fields.forEach((field, index) => {
            const card = document.createElement('div');
            card.className = 'field-config-card';
            card.dataset.id = field.id;
            
            const validationRulesHTML = field.validations.map(rule => `
                <div class="validation-rule" data-rule-id="${rule.id}">
                    <select class="validation-type">
                        <option value="notEmpty" ${rule.type === 'notEmpty' ? 'selected' : ''}>Not Empty</option>
                        <option value="minLength" ${rule.type === 'minLength' ? 'selected' : ''}>Min Length</option>
                        <option value="maxLength" ${rule.type === 'maxLength' ? 'selected' : ''}>Max Length</option>
                        <option value="isEmail" ${rule.type === 'isEmail' ? 'selected' : ''}>Email</option>
                        <option value="customPassword" ${rule.type === 'customPassword' ? 'selected' : ''}>Password</option>
                    </select>
                    <input type="number" class="validation-value" placeholder="Value" value="${rule.value || ''}" style="display: ${['minLength', 'maxLength'].includes(rule.type) ? 'block' : 'none'}">
                    <input type="text" class="validation-message" placeholder="Error Message" value="${rule.message || ''}">
                    <button class="danger delete-validation-btn">X</button>
                </div>
            `).join('');
            
            const potentialParentFields = form.fields.filter(f => f.id !== field.id && f.type === 'date');
            const parentFieldOptions = potentialParentFields.map(p => `<option value="${p.id}" ${field.derivation?.parentFieldIds[0] === p.id ? 'selected' : ''}>${p.label}</option>`).join('');

            card.innerHTML = `
                <div class="reorder-controls">
                    <button class="move-field-btn" data-direction="up" ${index === 0 ? 'disabled' : ''}>▲</button>
                    <button class="move-field-btn" data-direction="down" ${index === form.fields.length - 1 ? 'disabled' : ''}>▼</button>
                </div>
                <div class="config-content">
                    <div class="config-header">
                        <span class="field-type-chip">${field.type}</span>
                        <button class="danger delete-field-btn">Delete Field</button>
                    </div>
                    <div class="config-grid">
                        <div class="config-group">
                            <label>Label</label>
                            <input type="text" class="field-label" value="${field.label}">
                        </div>
                        <div class="config-group">
                            <label>Required</label>
                            <div class="checkbox-group">
                                <input type="checkbox" class="field-required" ${field.required ? 'checked' : ''}>
                            </div>
                        </div>
                        ${['select', 'radio'].includes(field.type) ? `
                        <div class="config-group full-width">
                            <label>Options (comma-separated)</label>
                            <input type="text" class="field-options" value="${(field.options || []).join(', ')}">
                        </div>` : ''}
                    </div>
                    <hr>
                    <h4>Advanced</h4>
                    <div class="checkbox-group">
                        <input type="checkbox" class="field-is-derived" ${field.isDerived ? 'checked' : ''}>
                        <label>Is Derived Field?</label>
                    </div>
                    <div class="derived-config" style="display: ${field.isDerived ? 'block' : 'none'}; margin-top: 1rem;">
                        <label>Parent Field (for Age)</label>
                        <select class="derived-parent-field">
                            <option value="">Select a date field</option>
                            ${parentFieldOptions}
                        </select>
                    </div>
                    <hr>
                    <h4>Validation Rules</h4>
                    <div class="validation-rules-container">${validationRulesHTML}</div>
                    <button class="secondary add-validation-btn">Add Rule</button>
                </div>
            `;
            formBuilderFieldsContainer.appendChild(card);
        });
    };
    
    // Renders the interactive preview of the current form.
    const renderPreviewView = () => {
        const form = getCurrentForm();
        if (!form) {
            navigateTo('myforms');
            return;
        }
        
        previewContainer.innerHTML = '';
        const formEl = document.createElement('form');
        formEl.className = 'preview-form';
        formEl.noValidate = true;
        
        let formHTML = `<h2>${form.name}</h2>`;
        form.fields.forEach(field => {
            const requiredLabel = field.required ? ' *' : '';
            let fieldHTML = `<div class="form-field" data-field-id="${field.id}">`;
            
            if (field.type !== 'checkbox') {
                 fieldHTML += `<label for="field-${field.id}">${field.label}${requiredLabel}</label>`;
            }
            
            switch(field.type) {
                case 'text':
                case 'number':
                case 'date':
                    fieldHTML += `<input type="${field.type}" id="field-${field.id}" name="${field.id}" ${field.isDerived ? 'disabled' : ''}>`;
                    break;
                case 'textarea':
                    fieldHTML += `<textarea id="field-${field.id}" name="${field.id}"></textarea>`;
                    break;
                case 'select':
                    fieldHTML += `<select id="field-${field.id}" name="${field.id}">`;
                    fieldHTML += `<option value="">Select an option</option>`;
                    field.options?.forEach(opt => {
                        fieldHTML += `<option value="${opt}">${opt}</option>`;
                    });
                    fieldHTML += `</select>`;
                    break;
                case 'radio':
                    fieldHTML += `<div class="radio-group">`;
                    field.options?.forEach((opt, i) => {
                       fieldHTML += `<label><input type="radio" name="${field.id}" value="${opt}"> ${opt}</label>`;
                    });
                    fieldHTML += `</div>`;
                    break;
                case 'checkbox':
                    fieldHTML += `<div class="checkbox-group"><label><input type="checkbox" id="field-${field.id}" name="${field.id}" value="true"> ${field.label}${requiredLabel}</label></div>`;
                    break;
            }
            
            fieldHTML += `<div class="error-message"></div></div>`;
            formHTML += fieldHTML;
        });
        
        formHTML += `<button type="submit" class="primary">Submit</button>`;
        formEl.innerHTML = formHTML;
        previewContainer.appendChild(formEl);
    };
    
    // Validates a single field in the preview form and displays an error message.
    const validatePreviewField = (fieldEl, form) => {
        const fieldWrapper = fieldEl.closest('.form-field');
        if (!fieldWrapper) return true;

        const fieldId = fieldWrapper.dataset.fieldId;
        const fieldConfig = form.fields.find(f => f.id === fieldId);
        const errorContainer = fieldWrapper.querySelector('.error-message');
        
        let value;
        if (fieldConfig.type === 'checkbox') {
            value = fieldEl.checked;
        } else {
            value = fieldEl.value;
        }
        
        let errorMessage = null;
        if (fieldConfig.required && !value) {
            errorMessage = 'This field is required.';
        }
        
        for (const rule of fieldConfig.validations) {
            if(errorMessage) break;
            switch(rule.type) {
                case 'notEmpty':
                    if (!value) errorMessage = rule.message || 'Should not be empty';
                    break;
                case 'minLength':
                    if (String(value).length < rule.value) errorMessage = rule.message || `Minimum length is ${rule.value}`;
                    break;
                case 'maxLength':
                    if (String(value).length > rule.value) errorMessage = rule.message || `Maximum length is ${rule.value}`;
                    break;
                case 'isEmail':
                    if (!/\\S+@\\S+\\.\\S+/.test(value)) errorMessage = rule.message || 'Invalid email format';
                    break;
                case 'customPassword':
                    if (!/^(?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d]{8,}$/.test(value)) errorMessage = rule.message || 'Password needs 8 chars and a number';
                    break;
            }
        }
        
        errorContainer.textContent = errorMessage || '';
        return !errorMessage;
    };


    // --- EVENT LISTENERS ---
    // Uses event delegation where possible for performance.
    
    navButtons.create.addEventListener('click', createNewForm);
    navButtons.myforms.addEventListener('click', () => navigateTo('myforms'));

    formNameInput.addEventListener('input', (e) => {
        const form = getCurrentForm();
        if (form) {
            form.name = e.target.value;
            saveFormsToStorage();
        }
    });

    addFieldButtonsContainer.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON') {
            addField(e.target.dataset.type);
        }
    });
    
    formBuilderFieldsContainer.addEventListener('input', (e) => {
        const fieldCard = e.target.closest('.field-config-card');
        if (!fieldCard) return;
        const fieldId = fieldCard.dataset.id;
        
        if (e.target.classList.contains('field-label')) {
            updateField(fieldId, { label: e.target.value });
        } else if (e.target.classList.contains('field-options')) {
            updateField(fieldId, { options: e.target.value.split(',').map(s => s.trim()) });
        } else if (e.target.classList.contains('validation-message') || e.target.classList.contains('validation-value')) {
            const ruleEl = e.target.closest('.validation-rule');
            const ruleId = ruleEl.dataset.ruleId;
            const form = getCurrentForm();
            const field = form.fields.find(f => f.id === fieldId);
            const rule = field.validations.find(r => r.id === ruleId);
            if (e.target.classList.contains('validation-message')) {
                rule.message = e.target.value;
            } else {
                rule.value = e.target.value;
            }
            saveFormsToStorage();
        }
    });

    formBuilderFieldsContainer.addEventListener('change', (e) => {
        const fieldCard = e.target.closest('.field-config-card');
        if (!fieldCard) return;
        const fieldId = fieldCard.dataset.id;

        if (e.target.classList.contains('field-required')) {
            updateField(fieldId, { required: e.target.checked });
        } else if(e.target.classList.contains('field-is-derived')) {
            updateField(fieldId, { isDerived: e.target.checked });
        } else if(e.target.classList.contains('derived-parent-field')) {
            const form = getCurrentForm();
            const field = form.fields.find(f => f.id === fieldId);
            if(field) {
                field.derivation = { parentFieldIds: [e.target.value], formula: 'age' };
                saveFormsToStorage();
                renderCreateView();
            }
        } else if (e.target.classList.contains('validation-type')) {
            const ruleEl = e.target.closest('.validation-rule');
            const ruleId = ruleEl.dataset.ruleId;
            const form = getCurrentForm();
            const field = form.fields.find(f => f.id === fieldId);
            const rule = field.validations.find(r => r.id === ruleId);
            rule.type = e.target.value;
            saveFormsToStorage();
            renderCreateView(); // Re-render to show/hide value input
        }
    });

    formBuilderFieldsContainer.addEventListener('click', (e) => {
        const fieldCard = e.target.closest('.field-config-card');
        if (!fieldCard) return;
        const fieldId = fieldCard.dataset.id;

        if (e.target.classList.contains('delete-field-btn')) {
            deleteField(fieldId);
        } else if (e.target.classList.contains('add-validation-btn')) {
            const form = getCurrentForm();
            const field = form.fields.find(f => f.id === fieldId);
            field.validations.push({ id: generateId(), type: 'notEmpty', message: 'This field is required' });
            saveFormsToStorage();
            renderCreateView();
        } else if (e.target.classList.contains('delete-validation-btn')) {
            const ruleId = e.target.closest('.validation-rule').dataset.ruleId;
            const form = getCurrentForm();
            const field = form.fields.find(f => f.id === fieldId);
            field.validations = field.validations.filter(r => r.id !== ruleId);
            saveFormsToStorage();
            renderCreateView();
        } else if (e.target.classList.contains('move-field-btn')) {
            moveField(fieldId, e.target.dataset.direction);
        }
    });
    
    formsListContainer.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (!button) return;

        const formId = button.dataset.id;
        if (button.classList.contains('preview-form-btn')) {
            state.currentFormId = formId;
            navigateTo('preview');
        } else if (button.classList.contains('edit-form-btn')) {
            state.currentFormId = formId;
            navigateTo('create');
        } else if (button.classList.contains('delete-form-btn')) {
            if (confirm('Are you sure you want to delete this form?')) {
                state.forms = state.forms.filter(f => f.id !== formId);
                saveFormsToStorage(); // Explicitly save to localStorage
                renderMyFormsView(); // Only render the forms view, don't call full render()
            }
        }
    });
    
    saveBtn.addEventListener('click', () => {
        const form = getCurrentForm();
        if(form) {
            modalFormNameInput.value = form.name;
            saveModal.classList.add('active');
        }
    });
    
    modalSaveBtn.addEventListener('click', () => {
        const form = getCurrentForm();
        if(form) {
            form.name = modalFormNameInput.value.trim() || 'Untitled Form';
            saveModal.classList.remove('active');
            saveFormsToStorage();
            alert(`Form "${form.name}" saved!`);
            navigateTo('myforms');
        }
    });
    
    modalCancelBtn.addEventListener('click', () => saveModal.classList.remove('active'));

    previewBtn.addEventListener('click', () => {
        if(state.currentFormId) {
            navigateTo('preview');
        }
    });
    
    previewContainer.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = getCurrentForm();
        let isFormValid = true;
        
        form.fields.forEach(field => {
            const fieldEl = e.target.querySelector(`[name="${field.id}"]`);
            if (fieldEl && !validatePreviewField(fieldEl, form)) {
                isFormValid = false;
            }
        });
        
        if(isFormValid) {
            alert('Form submitted successfully!');
        } else {
            alert('Please fix the errors before submitting.');
        }
    });
    
    previewContainer.addEventListener('input', (e) => {
        const form = getCurrentForm();
        if (!form) return;

        validatePreviewField(e.target, form);
        
        // Derived field logic
        form.fields.forEach(field => {
            if(field.isDerived && field.derivation?.formula === 'age') {
                const parentId = field.derivation.parentFieldIds[0];
                const parentEl = previewContainer.querySelector(`[name="${parentId}"]`);
                if(parentEl && parentEl.value) {
                    const birthDate = new Date(parentEl.value);
                    const today = new Date();
                    if(!isNaN(birthDate.getTime())) { // Check if date is valid
                        let age = today.getFullYear() - birthDate.getFullYear();
                        const m = today.getMonth() - birthDate.getMonth();
                        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
                            age--;
                        }
                        const derivedEl = previewContainer.querySelector(`[name="${field.id}"]`);
                        if(derivedEl) derivedEl.value = age >= 0 ? age : '';
                    }
                }
            }
        });
    });


    // --- INITIALIZATION ---
    // The first function to run when the script loads.
    const init = () => {
        loadFormsFromStorage();
        navigateTo('myforms');
    };

    init();
});
