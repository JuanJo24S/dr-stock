import { CommonModule } from '@angular/common';
import { User } from '../model/user.interface';
import { UserService } from '../service/user.service';
import { Component, OnInit } from '@angular/core';
import { AuthService } from '../service/auth.service';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SharedService } from '../service/shared.service';
import BusinessSettingsComponent from '../business-settings/business-settings.component';


@Component({
  selector: 'app-admin-controll',
  standalone: true,
  imports: [CommonModule, FormsModule, BusinessSettingsComponent],
  templateUrl: './admin-controll.component.html',
  styleUrl: './admin-controll.component.css',
})
export default class AdminControllComponent implements OnInit {
  users: User[] = [];

  // Búsqueda de la tabla principal
  tableSearch: string = '';
  visibleUsers: User[] = [];
  isLoading = true;

  /** Error de validación mostrado dentro del modal. */
  formError: string = '';

  //User variables
  id: number | null = null;
  search: string = ''; //Also can be userName
  userName: string = '';
  role: string = '';
  password: string = '';
  confirmPassword: string = '';

  //Modal variables
  showRegisterModal: boolean = false;
  showChangePasswordModal: boolean = false;
  typeForm: boolean = true;
  isInputFocused: boolean = false;
  typeConfigForm: boolean = true;

  currentId: number | null = this.authService.getId();
  filteredUsers: User[] = [];

  showConfirmDeleteModal = false;
  selectedItemId: number | null = null;

  constructor(private userService: UserService, private authService: AuthService, private router: Router,
    private sharedService: SharedService) { }

  // Abrir el modal de confirmación de eliminación
  openConfirmDeleteModal(itemId: number) {
    this.selectedItemId = itemId;
    this.showConfirmDeleteModal = true;
  }

  // Confirmar la eliminación del ítem
  confirmDelete() {
    if (this.selectedItemId !== null) {
      // Aquí va tu lógica para eliminar el ítem, puedes usar un servicio para hacer la petición HTTP
      this.deleteUser(this.selectedItemId);
      this.closeModal();
      this.selectedItemId = null;
    }
  }

  // Cerrar el modal
  closeModal() {
    this.showConfirmDeleteModal = false;
  }

  filterUsers() {
    const query = this.search.toLowerCase();
    this.filteredUsers = this.users.filter(
      (user) =>
        user.id?.toString().includes(query) ||
        user.userName?.toLocaleLowerCase().includes(query)
    );
  }

  updateCurrentId() {
    this.currentId = this.authService.getId();
  }

  loadUsers() {
    this.isLoading = true;
    this.userService.list().subscribe({
      next: (users: User[]) => {
        this.users = users;
        this.applyTableFilter();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error al obtener usuarios:', error);
        this.isLoading = false;
      },
    });
  }

  /** Filtra la tabla de usuarios por id, nombre o rol. */
  applyTableFilter() {
    const query = this.tableSearch.trim().toLowerCase();

    this.visibleUsers = !query
      ? [...this.users]
      : this.users.filter((user) =>
          user.id?.toString().includes(query) ||
          user.userName?.toLowerCase().includes(query) ||
          user.role?.toLowerCase().includes(query)
        );
  }

  clearTableSearch() {
    this.tableSearch = '';
    this.applyTableFilter();
  }


  deleteUser(id: number | null) {
    if (id === null) {
      console.error('No se ha seleccionado un producto para eliminar');
      return;
    }

    this.userService.deleteUser(id).subscribe({
      next: () => {
        console.log('Usuario eliminado exitosamente', id);
        this.loadUsers();
      },
      error: (error) => {
        console.error('Error al eliminar el usuario', id, error);
      },
    });
  }

  create() {
    this.formError = '';

    if (!this.search || !this.role || !this.password || !this.confirmPassword) {
      this.formError = 'Todos los campos son obligatorios';
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.formError = 'Las contraseñas no coinciden';
      return;
    }

    const account: User = this.userInfo();

    this.authService.createAccount(account).subscribe({
      next: () => {
        this.closeRegisterModal();
        this.clearFields();
        this.loadUsers();
      },
      error: (error) => {
        console.error('Error en el registro', error);
        this.formError = 'No se pudo crear el usuario. Intenta de nuevo.';
      },
    });
  }

  updateUser() {
    if (this.id === null) {
      console.error('No se ha seleccionado un usuario para editar');
      return;
    }

    const user: User = this.userInfo();
    this.userService.update(this.id, user).subscribe({
      next: () => {
        console.log('Usuario actualizado exitosamente', user.id);
        this.isCurrentUser();
        this.closeRegisterModal();
        this.loadUsers();
      },
      error: (error) => {
        console.error('Error al actualizar el usuario', user.id, error);
      },
    });
  }




  changePassword() {
    if (this.id === null) {
      console.error('No se ha seleccionado un usuario para editar');
      return;
    }

    const user: User = this.userInfo();
    this.authService.changePassword(this.id, user).subscribe({
      next: () => {
        this.logOut();

      }
    })
  }


  conditionalBtn() {
    (!this.typeForm) ? this.updateUser() : this.create();
  }

  selectedUser(user: User) {
    this.id = user.id ?? null;
    this.search = user.userName || "";
    this.role = user.role || ""
    this.isInputFocused = false;

  }

  isCurrentUser() {
    if (this.currentId === this.id) {
      this.logOut()
    }
  }

  logOut() {
    alert("Cerrando seccion por edicion de usuario local")
    localStorage.clear();
    this.router.navigate(['/auth']);
  }


  editUserModal() {
    this.formError = '';
    this.typeForm = false;
    this.showRegisterModal = true;
  }

  openRegisterModal() {
    this.formError = '';
    this.clearFields();
    this.typeForm = true;
    this.showRegisterModal = true;
  }

  closeRegisterModal() {
    this.showRegisterModal = false;
    this.formError = '';
    this.isInputFocused = false;
  }

  openChangePasswordModal() {
    this.showChangePasswordModal = true;
  }

  closeChangePasswordModal() {
    this.showChangePasswordModal = false;
  }

  onConfigFormChange(showConfigForm: boolean) {
    this.typeConfigForm = showConfigForm;
  }

  ngOnInit(): void {
    this.sharedService.booleanValue$.subscribe(value => {
      this.typeConfigForm = value;
    })

    this.updateCurrentId();
    this.loadUsers();
  }

  clearFields() {
    this.id = null;
    this.search = '';
    this.role = '';
    this.password = '';
    this.confirmPassword = '';
  }

  private userInfo(): User {
    return {
      id: this.id,
      userName: this.search,
      role: this.role,
      password: this.password,
    };
  }
}
